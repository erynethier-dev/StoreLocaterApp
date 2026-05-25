using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Newtonsoft.Json;
using Serilog;
using StoreLocatorApp.Admin.Data;
using StoreLocatorApp.Admin.Models;

namespace StoreLocatorApp.Admin.Helper
{
    public static class AdminDBInitializer
    {
        public static async Task Initialize(IServiceProvider serviceProvider, IConfiguration configuration)
        {
            using var scope = serviceProvider.CreateScope();
            var ctx = scope.ServiceProvider.GetRequiredService<SLAdminDbContext>();
            RoleManager<IdentityRole> roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

            try
            {
                ctx.Database.Migrate();
                await SeedRolesAsync(roleManager);
            }
            catch (Exception ex)
            {
                Log.Error(ex, "An error occurred while applying migrations in Admin Portal.");
            }
        }

        public static async Task SeedRolesAsync(RoleManager<IdentityRole> roleManager)
        {
            string jsonFilePath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Helper", "roles.json");


            if (!File.Exists(jsonFilePath))
                return;

            var json = await File.ReadAllTextAsync(jsonFilePath);
            var config = JsonConvert.DeserializeObject<RoleSeedConfig>(json);

            if (config == null || config.Roles == null) return;

            foreach (var role in config.Roles)
            {
                if (!await roleManager.RoleExistsAsync(role))
                {
                    await roleManager.CreateAsync(new IdentityRole(role));
                }
            }
        }
    }

}
