using StoreLocatorApp.Common.Models;
using StoreLocatorApp.Domain.Entities;

namespace StoreLocatorApp.Domain.Interfaces.Integrations
{
    public interface IRetailerRepository
    {
        Task<List<RetailerMaster>> GetAllRetailersAsync();
        Task<RetailerMaster?> GetRetailerDetailsAsync(string retailerName);
        Task<RetailerMaster?> GetRetailerDetailsAsync(int retailerMasterId);
        Task<RetailerMaster> CreateReatilerAsync(RetailerMaster retailer);
        Task<RetailerMaster> UpdateReatilerAsync(RetailerMaster retailer);
        Task<(int insertedCount, string errorMessage)> ReplaceRetailerLocationsAsync(int retailerMasterId, Dictionary<int,RetailerLocation> retailerLocations, List<(int TempId, OperationHour Hour)> hours);
        Task<List<RetailerLocationResponse>> GetRetailerLocationsAsync(int shopId);
        Task<List<RetailerLocationResponse>> GetRetailerLocationsByStateAsync(int shopId);
        Task<List<int>> GetRetailerShopMappingsAsync(int shopId);
        Task UpdateRetailerShopMappingsAsync(List<int> newRetailerIds, int shopId);
        Task<Retailer?> GetRetailerShopMappingsAsync(int shopId, int retailerMasterId);
        Task<List<RetailerStateMapping>> GetRetailerStateMappingsAsync(int shopId, int retailerMasterId);
        Task UpdateExistingRetaileSettingsAsync(int shopId, int retailerMasterId, List<string>? States, List<string>? Tags, string? CustomPopupMessage);
    }
}
