using StoreLocatorApp.Domain.Entities;
namespace StoreLocatorApp.Domain.Interfaces.Integrations
{
    public interface IShopifyB2BRepository
    {
        Task<ShopifyB2B?> GetShopifyB2BDetailsAsync(int shopId);
        Task<ShopifyB2B> IntegrateShopifyB2BAsync(ShopifyB2B shopifyB2B);
        Task<ShopifyB2B> UpdateShopifyB2BAsync(ShopifyB2B shopifyB2B);
        Task<(bool success, string errorMessage)> RevokeShopifyB2BAccessAsync(int shopId);
        Task SyncLocationAsync(Location location);
        Task UpdateSyncDateAsync(int shopifyB2BId);
    }
}
