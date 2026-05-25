using StoreLocatorApp.Domain.Entities;

namespace StoreLocatorApp.Domain.Interfaces
{
    public interface IAppSettingsRepository
    {
        Task<Settings?> GetAppSettingsAsync(int shopId);
        Task<Settings> CreateAppSettingsAsync(Settings appSettings);
        Task<Settings> UpdateAppSettingsAsync(Settings appSettings);
        Task<List<SearchFilter>> GetSearchFiltersAsync(int shopId);
        Task<SearchFilter?> GetSearchFilterByIdAsync(int searchFilterId, int shopId);
        Task<SearchFilter> CreateSearchFilterAsync(SearchFilter searchFilter);
        Task<SearchFilter> UpdateSearchFilterAsync(SearchFilter searchFilter);
        Task DeleteSearchFilterAsync(int searchFilterId, int shopId);
        Task<List<SyncFrequencyMaster>> GetSyncFrequenciesAsync();
        Task<SyncFrequencyMaster?> GetSyncFrequencyAsync(int frequencyId);
    }
}
