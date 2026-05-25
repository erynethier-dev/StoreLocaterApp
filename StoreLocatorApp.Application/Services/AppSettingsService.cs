using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;

namespace StoreLocatorApp.Application.Services
{
    public class AppSettingsService : IAppSettingsService
    {
        private readonly IAppSettingsRepository _repository;
        private readonly int shopId = 0;
        public AppSettingsService(IAppSettingsRepository repository, IShopContext shopContext)
        {
            _repository = repository;
            shopId = shopContext.GetShopId();
        }

        public async Task<SettingsDTO?> GetAppSettingsAsync()
        {
            var settings = await _repository.GetAppSettingsAsync(shopId);
            return settings != null ? MapToSettingsDTO(settings) : null;
        }

        public async Task<SettingsDTO> CreateAppSettingsAsync(SettingsDTO dto)
        {
            var settings = await _repository.CreateAppSettingsAsync(MapToSettingsEntity(dto, shopId));
            return MapToSettingsDTO(settings);
        }

        public async Task<SettingsDTO> UpdateAppSettingsAsync(SettingsDTO dto)
        {
            var settings = await _repository.UpdateAppSettingsAsync(MapToSettingsEntity(dto, shopId));
            return MapToSettingsDTO(settings);
        }

        public async Task<List<SearchFilterDTO>> GetSearchFiltersAsync()
        {
            List<SearchFilter> searchFilters = await _repository.GetSearchFiltersAsync(shopId);
            return searchFilters.Select(MapToSearchFilterDTO).ToList();
        }
        public async Task<SearchFilterDTO?> GetSearchFilterByIdAsync(int searchFilterId)
        {
            SearchFilter? searchFilter = await _repository.GetSearchFilterByIdAsync(searchFilterId, shopId);
            return searchFilter != null ? MapToSearchFilterDTO(searchFilter) : null;
        }
        public async Task<SearchFilterDTO> CreateSearchFilterAsync(SearchFilterDTO dto)
        {
            dto.Id = 0;
            SearchFilter filter = await _repository.CreateSearchFilterAsync(MapToSearchFilterEntity(dto, shopId));
            return MapToSearchFilterDTO(filter);
        }

        public async Task<SearchFilterDTO> UpdateSearchFilterAsync(SearchFilterDTO dto)
        {
            SearchFilter filter = await _repository.UpdateSearchFilterAsync(MapToSearchFilterEntity(dto, shopId));
            return MapToSearchFilterDTO(filter);
        }

        public async Task DeleteSearchFilterAsync(int searchFilterId)
        {
            await _repository.DeleteSearchFilterAsync(searchFilterId, shopId);
        }

        public async Task<List<SyncFrequencyMasterDTO>> GetSyncFrequenciesAsync()
        {
            List<SyncFrequencyMaster> frequencies = await _repository.GetSyncFrequenciesAsync();
            return frequencies.Select(MapToSyncFrequencyMasterDTO).ToList();
        }

        private SyncFrequencyMasterDTO MapToSyncFrequencyMasterDTO(SyncFrequencyMaster frequency)
        {
            return new SyncFrequencyMasterDTO
            {
                Id = frequency.Id,
                Text = frequency.Text
            };
        }

        private SettingsDTO MapToSettingsDTO(Settings settings)
        {
            return new SettingsDTO
            {
                Language = settings.Language,
            };
        }

        private Settings MapToSettingsEntity(SettingsDTO dto, int shopId)
        {
            return new Settings
            {
                ShopId = shopId,
                Language = dto.Language,
            };
        }

        private SearchFilterDTO MapToSearchFilterDTO(SearchFilter searchFilter)
        {
            return new SearchFilterDTO
            {
                Id = searchFilter.SearchFilterId,
                Tag = searchFilter.Tag
            };
        }

        private SearchFilter MapToSearchFilterEntity(SearchFilterDTO dto, int shopId)
        {
            return new SearchFilter
            {
                SearchFilterId = dto.Id,
                ShopId = shopId,
                Tag = dto.Tag
            };
        }
    }
}
