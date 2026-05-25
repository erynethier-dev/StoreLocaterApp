using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Models;

namespace StoreLocatorApp.Application.Interfaces
{
    public interface ILocationService
    {
        Task<List<LocationResponse>> GetAllLocationsAsync();
        Task<LocationDTO?> GetLocationByIdAsync(int locationId);
        Task<List<LocationDTO>> GetLocationsByIdsAsync(List<int> locationIds);
        Task<LocationDTO> CreateLocationAsync(LocationDTO locationDTO);
        Task<LocationDTO> UpdateLocationAsync(LocationDTO locationDTO);
        Task DeleteLocationAsync(int locationId);
        Task<LocationInsights> GetInsightsAsync(char rangeType);
        Task<bool> IncrementClicksAsync();
        Task<bool> IncrementPageViewsAsync();
    }
}
