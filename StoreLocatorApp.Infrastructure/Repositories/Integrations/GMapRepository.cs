using Microsoft.EntityFrameworkCore;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces.Integrations;
using StoreLocatorApp.Infrastructure.Data;

namespace StoreLocatorApp.Infrastructure.Repositories.Integrations
{
    public class GMapRepository : IGMapRepository
    {
        private readonly SLContext _context;
        public GMapRepository(SLContext context)
        {
            _context = context;
        }

        public async Task<GMap?> GetGMapKeyAsync(int shopId)
        {
            return await _context.GMaps.Where(x => x.ShopId == shopId)
                        .AsNoTracking()
                        .FirstOrDefaultAsync();
        }

        public async Task<GMap> UpsertGMapKeyAsync(GMap gMap)
        {
            GMap? existingGMap = await _context.GMaps.Where(x => x.ShopId == gMap.ShopId).FirstOrDefaultAsync();

            if (existingGMap != null)
            {
                existingGMap.ApiKey = gMap.ApiKey;
            }
            else
            {
                _context.GMaps.Add(gMap);
            }
            await _context.SaveChangesAsync();
            return existingGMap != null ? existingGMap : gMap;
        }
    }
}
