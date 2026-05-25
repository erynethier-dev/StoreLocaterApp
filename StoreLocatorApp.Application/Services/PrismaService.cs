using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;

namespace StoreLocatorApp.Application.Services
{
    public class PrismaService : IPrismaService
    {
        private readonly IPrismaRepository _repository;
        public PrismaService(IPrismaRepository repository)
        {
            _repository = repository;
        }


        public async Task<ShopSession?> GetPrismaShopAsync(string shopName)
        {
            return await _repository.GetPrismaShopAsync(shopName);
        }
    }
}
