using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Serilog;
using StoreLocatorApp.Infrastructure.Data;
using System;

namespace StoreLocatorApp.Infrastructure.Helper
{
    public static class DatabaseInitializer
    {
        public static void Initialize(IServiceProvider serviceProvider, IConfiguration configuration)
        {
            using var scope = serviceProvider.CreateScope();
            var ctx = scope.ServiceProvider.GetRequiredService<SLContext>();

            try
            {
                Log.Information("Applying pending migrations (if any)...");
                ctx.Database.Migrate();
                Log.Information("Database migration completed.");

                var dataSeedEnable = configuration.GetValue<bool>("DataSeedEnable");
                if (dataSeedEnable)
                {
                    SeedDataHelper.SeedLocations(ctx);
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, "An error occurred while applying migrations or seeding data.");
            }
        }
    }
}
