using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Models;

namespace StoreLocatorApp.Domain.Interfaces
{
    public interface ILocationRepository
    {
        Task<List<Location>> GetAllLocationsAsync(int shopId);
        Task<Location?> GetLocationByIdAsync(int locationId, int shopId);
        Task<List<Location>> GetLocationsByIdsAsync(List<int> locationIds, int shopId);
        Task<Location> CreateLocationAsync(Location location);
        Task<int> CreateLocationsBulkAsync(List<Location> locations);
        Task<Location> UpdateLocationAsync(Location location);
        Task DeleteLocationAsync(int locationId, int shopId);
        Task<LocationInsights> GetInsightsAsync(int shopId, DateTime fromDate);
        Task<bool> IncrementClicksAsync(int shopId);
        Task<bool> IncrementPageViewsAsync(int shopId);
        Task<Location?> GetLocationBySerpApiQueryAsync(int shopId, string searchQuery);
    }
}
