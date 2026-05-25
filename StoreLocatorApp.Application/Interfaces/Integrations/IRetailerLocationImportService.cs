using Microsoft.AspNetCore.Http;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Models;

namespace StoreLocatorApp.Application.Interfaces.Integrations
{
    public interface IRetailerLocationImportService
    {
        Task<LocationImportResult> ImportRetailerLocationsAsync(IFormFile file, RetailerMasterDTO retailerMasterdto);
    }
}
