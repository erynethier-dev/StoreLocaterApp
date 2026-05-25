using Microsoft.EntityFrameworkCore;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using StoreLocatorApp.Infrastructure.Data;

namespace StoreLocatorApp.Infrastructure.Repositories
{
    public class AppSettingsRepository : IAppSettingsRepository
    {
        private readonly SLContext _context;
        public AppSettingsRepository(SLContext context)
        {
            _context = context;
        }

        public async Task<Settings?> GetAppSettingsAsync(int shopId)
        {
            return await _context.Settings.Where(x => x.ShopId == shopId)
                .AsNoTracking()
                .FirstOrDefaultAsync();
        }

        public async Task<Settings> CreateAppSettingsAsync(Settings appSettings)
        {
            _context.Settings.Add(appSettings);
            await _context.SaveChangesAsync();
            return appSettings;
        }

        public async Task<Settings> UpdateAppSettingsAsync(Settings appSettings)
        {
            var exctingSettings = await _context.Settings.Where(x => x.ShopId == appSettings.ShopId).FirstAsync();

            exctingSettings.Language = appSettings.Language;
            await _context.SaveChangesAsync();
            return exctingSettings;
        }

        public async Task<SearchFilter> CreateSearchFilterAsync(SearchFilter searchFilter)
        {
            _context.SearchFilters.Add(searchFilter);
            await _context.SaveChangesAsync();
            return searchFilter;
        }

        public async Task<List<SearchFilter>> GetSearchFiltersAsync(int shopId)
        {
            return await _context.SearchFilters.Where(x => x.ShopId == shopId)
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<SearchFilter?> GetSearchFilterByIdAsync(int searchFilterId, int shopId)
        {
            return await _context.SearchFilters.Where(x => x.SearchFilterId == searchFilterId && x.ShopId == shopId)
                .AsNoTracking()
                .FirstOrDefaultAsync();
        }

        public async Task<SearchFilter> UpdateSearchFilterAsync(SearchFilter searchFilter)
        {
            var existingSearchFilter = await _context.SearchFilters
                .Where(x => x.SearchFilterId == searchFilter.SearchFilterId && x.ShopId == searchFilter.ShopId)
                .FirstAsync();

            existingSearchFilter.Tag = searchFilter.Tag;
            await _context.SaveChangesAsync();
            return existingSearchFilter;
        }

        public async Task DeleteSearchFilterAsync(int searchFilterId, int shopId)
        {
            var filter = await _context.SearchFilters.Where(x => x.SearchFilterId == searchFilterId && x.ShopId == shopId).FirstAsync();

            _context.SearchFilters.Remove(filter);
            await _context.SaveChangesAsync();
        }

        public async Task<List<SyncFrequencyMaster>> GetSyncFrequenciesAsync()
        {
            return await _context.SyncFrequencyMasters.ToListAsync();
        }

        public async Task<SyncFrequencyMaster?> GetSyncFrequencyAsync(int frequencyId)
        {
            return await _context.SyncFrequencyMasters.Where(x => x.Id == frequencyId).FirstOrDefaultAsync();
        }
    }
}
