using Hangfire;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi.Models;
using Serilog;
using Serilog.Events;
using SQLitePCL;
using StoreLocatorApp.API.Extensions;
using StoreLocatorApp.API.Middleware;
using StoreLocatorApp.Infrastructure.Data;
using StoreLocatorApp.Infrastructure.Helper;
using StoreLocatorApp.Security.Middleware;

var builder = WebApplication.CreateBuilder(args);
Batteries.Init(); //Required for SQLite to work properly
// --- Configure Services ---
builder.Host.UseSerilog((context, config) =>
{
    config
          .ReadFrom.Configuration(context.Configuration)
          .WriteTo.File(
            path: "logs/errorlog.txt",
            rollingInterval: RollingInterval.Day,
            restrictedToMinimumLevel: LogEventLevel.Warning
          );
});

string conn = builder.Configuration.GetConnectionString("DefaultConnection")!;

builder.Services.AddDbContext<SLContext>(options =>
    options.UseSqlServer(conn));

// === Hangfire storage ===
builder.Services.AddHangfire(cfg => cfg
    .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
    .UseSimpleAssemblyNameTypeSerializer()
    .UseRecommendedSerializerSettings()
    .UseSqlServerStorage(conn)
);

// Worker
builder.Services.AddHangfireServer();

builder.Services.AddAppDI();
builder.Services.AddControllers();

var allowedOriginsString = builder.Configuration["AllowedDomain"]!;
var allowedOrigins = allowedOriginsString.Split(";", StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowStoreLocatorApp", policy =>
    {
        policy
            // Enable support for wildcard subdomains (e.g. https://*.trycloudflare.com)
            .SetIsOriginAllowedToAllowWildcardSubdomains()
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var isProduction = builder.Configuration.GetValue<bool>("isProduction");

if (!isProduction)
{
    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen(c =>
    {
        c.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "Staging API",
            Version = "v1",
            Description = "Swagger is enabled only on staging environment."
        });

        var xml = $"{System.Reflection.Assembly.GetExecutingAssembly().GetName().Name}.xml";
        var xmlPath = System.IO.Path.Combine(AppContext.BaseDirectory, xml);
        c.IncludeXmlComments(xmlPath, includeControllerXmlComments: true);

        // Let Swagger send Bearer JWTs
        c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
        {
            Name = "Authorization",
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            In = ParameterLocation.Header,
            Description = "Enter: {your shop name}"
        });

        c.AddSecurityRequirement(new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference
                    {
                        Type = ReferenceType.SecurityScheme,
                        Id = "Bearer"
                    }
                },
                Array.Empty<string>()
            }
        });
    });
}

var app = builder.Build();
app.UseMiddleware<ExceptionHandlingMiddleware>();

// *** Prod: actively block any accidental /swagger hits (returns 404) ***
if (isProduction)
{
    app.MapWhen(
        ctx => ctx.Request.Path.StartsWithSegments("/swagger", StringComparison.OrdinalIgnoreCase),
        blocked => blocked.Run(async ctx =>
        {
            ctx.Response.StatusCode = StatusCodes.Status404NotFound;
            await ctx.Response.WriteAsync("Not found.");
        })
    );
}

app.UseRouting();
app.UseCors("AllowStoreLocatorApp");
DatabaseInitializer.Initialize(app.Services, builder.Configuration);

// --- Configure Middleware Pipeline ---
app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseWhen(ctx =>
    ctx.Request.Path.StartsWithSegments("/sl-b3ckd00r"),
    appBuilder =>
    {
        appBuilder.UseMiddleware<AdminAuthMiddleware>();
    });

if (!isProduction)
{
    app.UseSwagger();
    app.UseSwaggerUI(o =>
    {
        o.DocumentTitle = "Staging API Docs";
        o.SwaggerEndpoint("/swagger/v1/swagger.json", "Staging v1");
    });
}

app.UseWhen(ctx =>
    !ctx.Request.Path.StartsWithSegments("/sl-b3ckd00r") &&
    !ctx.Request.Path.StartsWithSegments("/Images") &&
    !ctx.Request.Path.StartsWithSegments("/external-api") &&
    !ctx.Request.Path.StartsWithSegments("/api/Webhooks"),
    appBuilder =>
    {
        appBuilder.UseMiddleware<ShopifySessionTokenMiddleware>();
    });

app.MapControllers();
app.Map("/", () => "API is running...");
app.Run();
