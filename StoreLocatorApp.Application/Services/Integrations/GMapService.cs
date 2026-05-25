using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces.Integrations;

namespace StoreLocatorApp.Application.Services.Integrations
{
    public class GMapService : IGMapService
    {
        private readonly IShopContext _shopContext;
        private readonly IGMapRepository _repository;
        public GMapService(IShopContext shopContext, IGMapRepository repository)
        {
            _shopContext = shopContext;
            _repository = repository;
        }

        public async Task<GMapDTO?> GetGMapKeyAsync()
        {
            int shopId = _shopContext.GetShopId();
            GMap? gMap = await _repository.GetGMapKeyAsync(shopId);
            return gMap != null ? MapToGMapDTO(gMap) : null;
        }

        public async Task<GMapDTO> UpsertGMapKeyAsync(string apiKey)
        {
            int shopId = _shopContext.GetShopId();
            GMap gMap = await _repository.UpsertGMapKeyAsync(MapToGMapEntity(apiKey, shopId));
            return MapToGMapDTO(gMap);
        }

        private GMapDTO MapToGMapDTO(GMap gMap)
        {
            return new GMapDTO
            {
                ApiKey = gMap.ApiKey
            };
        }

        private GMap MapToGMapEntity(string apiKey, int shopId)
        {
            return new GMap
            {
                ShopId = shopId,
                ApiKey = apiKey
            };
        }
    }
}
