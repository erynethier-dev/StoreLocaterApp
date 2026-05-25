using StoreLocatorApp.Domain.Entities;

namespace StoreLocatorApp.Application.Interfaces
{
    public interface IPrismaService
    {
        Task<ShopSession?> GetPrismaShopAsync(string shopName);
    }
}
