using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore.Metadata.Conventions;
using Microsoft.Extensions.Configuration;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Common.Models;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;

namespace StoreLocatorApp.Infrastructure.Repositories
{
    public class PrismaRepository : IPrismaRepository
    {

        private readonly IConfiguration _configuration;

        public PrismaRepository(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        public async Task<ShopSession?> GetPrismaShopAsync(string shopName)
        {
            List<ShopifyAppDetail> appDetails = _configuration.GetSection("Shopify:AppDetails").Get<List<ShopifyAppDetail>>()!;
            ShopifyAppDetail? app = appDetails
                .FirstOrDefault(x => x.ShopName.Equals(shopName, StringComparison.OrdinalIgnoreCase))
                ?? appDetails
                .FirstOrDefault(x => x.ShopName.Equals(Constants.DEFAULT_SHOPNAME, StringComparison.OrdinalIgnoreCase));

            if (app is null)
                return null;

            await using var conn = new SqliteConnection($"Data Source={app.PrismaDBPath}");
            await conn.OpenAsync();

            string sql = @"
                        SELECT 
                            shop,
                            accessToken
                        FROM Session
                        WHERE shop = @shopName
                        LIMIT 1;
                        ";

            await using var cmd = new SqliteCommand(sql, conn);
            cmd.Parameters.AddWithValue("@shopName", shopName);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync())
                return null;    // not found

            return new ShopSession
            {
                Shop = reader.GetString(reader.GetOrdinal("shop")),
                AccessToken = reader.GetString(reader.GetOrdinal("accessToken")),
            };
        }
    }
}
