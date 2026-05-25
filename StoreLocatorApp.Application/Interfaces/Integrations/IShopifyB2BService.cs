using StoreLocatorApp.Application.DTOs;
namespace StoreLocatorApp.Application.Interfaces.Integrations
{
    public interface IShopifyB2BService
    {
        Task<ShopifyB2BDTO?> GetShopifyB2BDetailsAsync();
        Task<ShopifyB2BDTO> IntegrateShopifyB2BAsync(ShopifyB2BDTO shopifyB2BDTO);
        Task<ShopifyB2BDTO> UpdateShopifyB2BAsync(ShopifyB2BDTO shopifyB2BDTO);
        Task<(bool success, string errorMessage)> RevokeShopifyB2BAccessAsync();
    }
}
