using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Domain.Entities;

namespace StoreLocatorApp.Application.Interfaces
{
    public interface IShopService
    {
        Task<ShopDTO?> GetShopAsync(string shopName);
        Task<ShopDTO> GetShopAsync(int shopId);
        Task<ShopDTO> UpdateShopAsync(ShopDTO shopDTO);
        Task<ShopDTO> CreateShopAsync(ShopDTO shopDTO, ShopSubscription? subscription);

        Task RemoveShopDetailsAsync(string shopName);
        Task<string> UpdateShopifyShopId();
    }
}
