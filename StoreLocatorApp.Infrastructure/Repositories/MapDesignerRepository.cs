using Microsoft.EntityFrameworkCore;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using StoreLocatorApp.Infrastructure.Data;

namespace StoreLocatorApp.Infrastructure.Repositories
{
    public class MapDesignerRepository: IMapDesignerRepository
    {
        private readonly SLContext _context;
        public MapDesignerRepository(SLContext context)
        {
            _context = context;
        }

        public async Task<MapDesigner?> GetMapDesignerAsync(int shopId)
        {
            return await _context.MapDesigners.Where(x => x.ShopId == shopId)
                .AsNoTracking()
                .FirstOrDefaultAsync();
        }
        public async Task<MapDesigner> CreateMapDesignerAsync(MapDesigner mapDesigner)
        {
            _context.MapDesigners.Add(mapDesigner);
            await _context.SaveChangesAsync();
            return mapDesigner;
        }
        public async Task<MapDesigner> UpdateMapDesignerAsync(MapDesigner updatedMapDesigner)
        {
            var existingMapDesigner = await _context.MapDesigners.Where(x => x.ShopId == updatedMapDesigner.ShopId).FirstAsync();
            
            existingMapDesigner.ThemePrimaryColor = updatedMapDesigner.ThemePrimaryColor;
            existingMapDesigner.ThemeSecondaryColor = updatedMapDesigner.ThemeSecondaryColor;
            existingMapDesigner.ThemePrimaryFont = updatedMapDesigner.ThemePrimaryFont;
            existingMapDesigner.ThemeSecondaryFont = updatedMapDesigner.ThemeSecondaryFont;
            existingMapDesigner.MapHeight = updatedMapDesigner.MapHeight;
            existingMapDesigner.MapWidth = updatedMapDesigner.MapWidth;
            existingMapDesigner.MapCenter = updatedMapDesigner.MapCenter;
            existingMapDesigner.MapZoomLevel = updatedMapDesigner.MapZoomLevel;
            existingMapDesigner.MarkerCustom = updatedMapDesigner.MarkerCustom;
            existingMapDesigner.MarkerPreset = updatedMapDesigner.MarkerPreset;
            existingMapDesigner.MarkerColor = updatedMapDesigner.MarkerColor;
            existingMapDesigner.MarkerHeight = updatedMapDesigner.MarkerHeight;
            existingMapDesigner.MarkerWidth = updatedMapDesigner.MarkerWidth;
            existingMapDesigner.PopupBackgroundColor = updatedMapDesigner.PopupBackgroundColor;
            existingMapDesigner.PopupBorderColor = updatedMapDesigner.PopupBorderColor;
            existingMapDesigner.PopupShowBorder = updatedMapDesigner.PopupShowBorder;
            existingMapDesigner.PopupBorderRadius = updatedMapDesigner.PopupBorderRadius;
            existingMapDesigner.PopupPrimaryColor = updatedMapDesigner.PopupPrimaryColor;
            existingMapDesigner.PopupSecondaryColor = updatedMapDesigner.PopupSecondaryColor;
            existingMapDesigner.PopupShadowColor = updatedMapDesigner.PopupShadowColor;
            existingMapDesigner.PopupShadowEnabled = updatedMapDesigner.PopupShadowEnabled;
            existingMapDesigner.PopupShadowtransparency = updatedMapDesigner.PopupShadowtransparency;
            existingMapDesigner.PopupShadowBlurRadius = updatedMapDesigner.PopupShadowBlurRadius;
            existingMapDesigner.PopupShadowX = updatedMapDesigner.PopupShadowX;
            existingMapDesigner.PopupShadowY = updatedMapDesigner.PopupShadowY;

            await _context.SaveChangesAsync();
            return existingMapDesigner;
        }
    }
}
