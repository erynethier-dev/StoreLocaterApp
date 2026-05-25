using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Common.Models;

namespace StoreLocatorApp.Application.Interfaces.Integrations
{
    public interface IRetailerService
    {
        Task<List<RetailerMasterDTO>> GetAllRetailersAsync();
        Task<RetailerMasterDTO?> GetRetailerDetailsAsync(string name);
        Task<RetailerMasterDTO?> GetRetailerDetailsAsync(int retailerMasterId);
        Task<RetailerMasterDTO> CreateRetailerAsync(RetailerMasterRequest newRetailer);
        Task<RetailerMasterDTO> UpdateRetailerAsync(RetailerMasterRequest updatedRetailer, string? existingLogoURL);
        Task<List<int>> GetRetailerShopMappingsAsync();
        Task UpdateRetailerShopMappingsAsync(List<int> newRetailerIds);
        Task<List<RetailerLocationResponse>> GetRetailerLocationsAsync();
        Task<List<RetailerLocationResponse>> GetRetailerLocationsByStateAsync();
        Task<RetailerSettings> GetRetailerSettingsAsync(int retailerId);
        Task UpdateExistingRetaileSettingsAsync(RetailerSettings settings);
    }
}
