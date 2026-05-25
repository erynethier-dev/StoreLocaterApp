using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Net.Http.Headers;
using StoreLocatorApp.Admin.Data;
using StoreLocatorApp.Admin.Helper;
using StoreLocatorApp.Admin.Middleware;
using StoreLocatorApp.Infrastructure.Data;
using StoreLocatorApp.Infrastructure.Helper;
using System.Net;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");
//builder.Services.AddDbContext<SLContext>(options =>
//    options.UseSqlServer(connectionString));

// Identity context (separate migrations + separate history table)
builder.Services.AddDbContext<SLAdminDbContext>(options =>
    options.UseSqlServer(connectionString, sql =>
    {
        sql.MigrationsAssembly("StoreLocatorApp.Admin");           // keep Identity migrations in MVC project
        sql.MigrationsHistoryTable("__EFMigrationsHistory_Identity"); // avoid conflict with existing app history
    }));

// Domain context (uses existing __EFMigrationsHistory)
builder.Services.AddDbContext<SLContext>(options =>
    options.UseSqlServer(connectionString, sql =>
    {
        sql.MigrationsAssembly("StoreLocatorApp.Infrastructure");
        // Do NOT change history table here
    }));

builder.Services.AddDatabaseDeveloperPageExceptionFilter();

builder.Services
    .AddDefaultIdentity<IdentityUser>(options => options.SignIn.RequireConfirmedAccount = false)
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<SLAdminDbContext>()
    .AddDefaultTokenProviders();

builder.Services.AddControllersWithViews()
    .AddMvcOptions(options =>
    {
        // This stops MVC from inferring [Required] from non-nullable reference types
        options.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true;
    });
builder.Services.ConfigureApplicationCookie(options =>
{
    options.ExpireTimeSpan = TimeSpan.FromHours(1);
    options.LoginPath = "/Auth/Login";
    options.AccessDeniedPath = "/Error/401";
});

var app = builder.Build();
app.UseMiddleware<ExceptionHandlingMiddleware>();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
    app.UseMigrationsEndPoint();
}
else
{
    app.UseExceptionHandler("/Error/500");
    app.UseStatusCodePagesWithReExecute("/Error/{0}");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}
await AdminDBInitializer.Initialize(app.Services, builder.Configuration);
app.UseHttpsRedirection();
app.Use(async (context, next) =>
{
    if (context.Request.Headers.ContainsKey(HeaderNames.UserAgent))
    {
        var userAgent = context.Request.Headers[HeaderNames.UserAgent].ToString();

        if (new BotsAgents().IsBotAgent(userAgent))
        {
            context.Response.Clear();
            context.Response.StatusCode = (int)HttpStatusCode.Unauthorized;
            await context.Response.WriteAsync("Unauthorized - Bot Detected");
            return;
        }
    }
    await next();
});

app.UseStaticFiles();

app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");
app.MapRazorPages();

app.Run();
