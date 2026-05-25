using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;

namespace StoreLocatorApp.Application.Services
{
    public class MapDesignerService : IMapDesignerService
    {
        private readonly IMapDesignerRepository _repository;
        private readonly int shopId;

        public MapDesignerService(IMapDesignerRepository repository, IShopContext shopContext)
        {
            _repository = repository;
            shopId = shopContext.GetShopId();
        }

        public async Task<MapDesignerDTO?> GetMapDesignerAsync()
        {
            var mapDesigner = await _repository.GetMapDesignerAsync(shopId);
            return mapDesigner != null ? MapToDTO(mapDesigner) : null;
        }

        public async Task<MapDesignerDTO> CreateMapDesignerAsync(MapDesignerDTO mapDesignerDTO)
        {
            var mapDesigner = await _repository.CreateMapDesignerAsync(MapToEntity(mapDesignerDTO, shopId));
            return MapToDTO(mapDesigner);
        }

        public async Task<MapDesignerDTO> UpdateMapDesignerAsync(MapDesignerDTO mapDesignerDTO)
        {
            var mapDesigner = await _repository.UpdateMapDesignerAsync(MapToEntity(mapDesignerDTO, shopId));
            return MapToDTO(mapDesigner);
        }

        private MapDesignerDTO MapToDTO(MapDesigner mapDesigner)
        {
            return new MapDesignerDTO
            {
                ThemePrimaryColor = mapDesigner.ThemePrimaryColor,
                ThemeSecondaryColor = mapDesigner.ThemeSecondaryColor,
                ThemePrimaryFont = mapDesigner.ThemePrimaryFont,
                ThemeSecondaryFont = mapDesigner.ThemeSecondaryFont,
                MapHeight = mapDesigner.MapHeight,
                MapWidth = mapDesigner.MapWidth,
                MapCenter = mapDesigner.MapCenter,
                MapZoomLevel = mapDesigner.MapZoomLevel,
                MarkerCustom = mapDesigner.MarkerCustom,
                MarkerPreset = mapDesigner.MarkerPreset,
                MarkerColor = mapDesigner.MarkerColor,
                MarkerHeight = mapDesigner.MarkerHeight,
                MarkerWidth = mapDesigner.MarkerWidth,
                PopupBackgroundColor = mapDesigner.PopupBackgroundColor,
                PopupBorderColor = mapDesigner.PopupBorderColor,
                PopupShowBorder = mapDesigner.PopupShowBorder,
                PopupBorderRadius = mapDesigner.PopupBorderRadius,
                PopupPrimaryColor = mapDesigner.PopupPrimaryColor,
                PopupSecondaryColor = mapDesigner.PopupSecondaryColor,
                PopupShadowColor = mapDesigner.PopupShadowColor,
                PopupShadowEnabled = mapDesigner.PopupShadowEnabled,
                PopupShadowtransparency = mapDesigner.PopupShadowtransparency,
                PopupShadowBlurRadius = mapDesigner.PopupShadowBlurRadius,
                PopupShadowX = mapDesigner.PopupShadowX,
                PopupShadowY = mapDesigner.PopupShadowY
            };
        }
        private MapDesigner MapToEntity(MapDesignerDTO dto, int shopId)
        {
            return new MapDesigner
            {
                ShopId = shopId,
                ThemePrimaryColor = dto.ThemePrimaryColor,
                ThemeSecondaryColor = dto.ThemeSecondaryColor,
                ThemePrimaryFont = dto.ThemePrimaryFont,
                ThemeSecondaryFont = dto.ThemeSecondaryFont,
                MapHeight = dto.MapHeight,
                MapWidth = dto.MapWidth,
                MapCenter = dto.MapCenter,
                MapZoomLevel = dto.MapZoomLevel,
                MarkerCustom = dto.MarkerCustom,
                MarkerPreset = dto.MarkerPreset,
                MarkerColor = dto.MarkerColor,
                MarkerHeight = dto.MarkerHeight,
                MarkerWidth = dto.MarkerWidth,
                PopupBackgroundColor = dto.PopupBackgroundColor,
                PopupBorderColor = dto.PopupBorderColor,
                PopupShowBorder = dto.PopupShowBorder,
                PopupBorderRadius = dto.PopupBorderRadius,
                PopupPrimaryColor = dto.PopupPrimaryColor,
                PopupSecondaryColor = dto.PopupSecondaryColor,
                PopupShadowColor = dto.PopupShadowColor,
                PopupShadowEnabled = dto.PopupShadowEnabled,
                PopupShadowtransparency = dto.PopupShadowtransparency,
                PopupShadowBlurRadius = dto.PopupShadowBlurRadius,
                PopupShadowX = dto.PopupShadowX,
                PopupShadowY = dto.PopupShadowY
            };
        }


    }
}
