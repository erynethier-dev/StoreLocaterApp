using StoreLocatorApp.Domain.Entities;

namespace StoreLocatorApp.Domain.Interfaces
{
    public interface IShopRepository
    {
        Task<ShopMaster?> GetShopAsync(string shopName);
        Task<ShopMaster> GetShopAsync(int shopId);
        Task<ShopMaster> UpdateShopAsync(ShopMaster shopMaster);
        Task<ShopMaster> CreateShopAsync(ShopMaster shopMaster);
        Task SaveFaireAuthState(int shopId, string state, DateTime expireAt);
        Task<ShopMaster?> GetShopByStateAsync(string state);

        Task RemoveShopDetailsAsync(string shopName);
        Task<List<ShopMaster>> GetShopsWithoutShopifyIdAsync(); //TODO: Temp
        Task UpdateShopifyShopIdAsync(ShopMaster shopMaster); //TODO: Temp
    }
}
