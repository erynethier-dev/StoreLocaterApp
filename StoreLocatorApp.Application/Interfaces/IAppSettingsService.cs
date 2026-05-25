using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Domain.Entities;

namespace StoreLocatorApp.Application.Interfaces
{
    public interface IAppSettingsService
    {
        Task<SettingsDTO?> GetAppSettingsAsync();
        Task<SettingsDTO> CreateAppSettingsAsync(SettingsDTO dto);
        Task<SettingsDTO> UpdateAppSettingsAsync(SettingsDTO dto);
        Task<List<SearchFilterDTO>> GetSearchFiltersAsync();
        Task<SearchFilterDTO?> GetSearchFilterByIdAsync(int searchFilterId);
        Task<SearchFilterDTO> CreateSearchFilterAsync(SearchFilterDTO dto);
        Task<SearchFilterDTO> UpdateSearchFilterAsync(SearchFilterDTO dto);
        Task DeleteSearchFilterAsync(int searchFilterId);
        Task<List<SyncFrequencyMasterDTO>> GetSyncFrequenciesAsync();
    }
}
