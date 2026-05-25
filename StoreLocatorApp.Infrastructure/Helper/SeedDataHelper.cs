using Microsoft.EntityFrameworkCore;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace StoreLocatorApp.Infrastructure.Helper
{
    public static class SeedDataHelper
    {
        public static void SeedLocations(SLContext context)
        {
            string jsonFilePath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Helper", "seedLocations.json");
            if (!File.Exists(jsonFilePath))
            {
                return;
            }

            string json = File.ReadAllText(jsonFilePath);
            var seedData = JsonSerializer.Deserialize<SeedDataModel>(json, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (seedData == null || seedData.Shops == null || seedData.Shops.Count == 0)
            {
                return;
            }

            // Ensure database is created before inserting data
            context.Database.EnsureCreated();

            foreach (var shop in seedData.Shops)
            {
                // Check if shop already exists
                if (context.Shops.Any(s => s.ShopName == shop.ShopName))
                {
                    Console.WriteLine($"Shop already exists: {shop.ShopName}");
                    continue; // Skip inserting duplicate shop
                }

                // Add shop (including all child entities)
                context.Shops.Add(shop);
            }

            //Save all shops & related data in one transaction
            context.SaveChanges();
        }
    }

    public class SeedDataModel
    {
        public List<ShopMaster> Shops { get; set; } = new();
    }
}
