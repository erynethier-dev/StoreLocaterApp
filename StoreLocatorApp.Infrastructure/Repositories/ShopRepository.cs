using Microsoft.EntityFrameworkCore;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using StoreLocatorApp.Infrastructure.Data;

namespace StoreLocatorApp.Infrastructure.Repositories
{
    public class ShopRepository : IShopRepository
    {
        private readonly SLContext _context;
        public ShopRepository(SLContext context)
        {
            _context = context;
        }

        public async Task<ShopMaster?> GetShopAsync(string shopName)
        {
            return await _context.Shops.AsNoTracking().FirstOrDefaultAsync(s => s.ShopName == shopName);
        }

        public async Task<ShopMaster> GetShopAsync(int shopId)
        {
            return await _context.Shops.AsNoTracking().FirstAsync(s => s.ShopId == shopId);
        }

        public async Task<ShopMaster> UpdateShopAsync(ShopMaster shopMaster)
        {
            var existing = await _context.Shops.FirstOrDefaultAsync(x=>x.ShopId == shopMaster.ShopId);
            if (existing == null)
                throw new InvalidOperationException("Shop not found");

            existing.AccessToken = shopMaster.AccessToken;
            existing.ShopName = shopMaster.ShopName;
            existing.LastUpdated = DateTime.UtcNow;
            existing.IsDeleted = shopMaster.IsDeleted;

            await _context.SaveChangesAsync();
            return existing;
        }

        public async Task<ShopMaster> CreateShopAsync(ShopMaster shopMaster)
        {
            _context.Shops.Add(shopMaster);
            await _context.SaveChangesAsync();
            return shopMaster;
        }

        public async Task SaveFaireAuthState(int shopId, string state, DateTime expireAt)
        {
            var existingShop = await _context.Shops.FirstOrDefaultAsync(x => x.ShopId == shopId);
            if (existingShop == null)
                throw new InvalidOperationException("Shop not found");

            existingShop.FaireAuthState = state;
            existingShop.FaireAuthStateExpiresAt = expireAt;
            _context.SaveChanges();
        }

        public async Task<ShopMaster?> GetShopByStateAsync(string state)
        {
            return await _context.Shops.AsNoTracking()
                .FirstOrDefaultAsync(s => s.FaireAuthState == state);
        }

        public async Task RemoveShopDetailsAsync(string shopName)
        {
            ShopMaster? shop = await _context.Shops.Where(s=>s.ShopName == shopName).FirstOrDefaultAsync();

            if (shop == null)
                return;

            _context.Shops.Remove(shop);
            await _context.SaveChangesAsync();
        }

        //TODO: Temp
        public async Task<List<ShopMaster>> GetShopsWithoutShopifyIdAsync()
        {
            return await _context.Shops.Where(x => string.IsNullOrEmpty(x.ShopifyShopId)).AsNoTracking().ToListAsync();
        }

        //TODO: Temp
        public async Task UpdateShopifyShopIdAsync(ShopMaster shopMaster)
        {
            var existing = await _context.Shops.FirstOrDefaultAsync(x => x.ShopId == shopMaster.ShopId);
            if (existing == null)
                return;

            existing.ShopifyShopId = shopMaster.ShopifyShopId;
            await _context.SaveChangesAsync();
        }
    }
}
