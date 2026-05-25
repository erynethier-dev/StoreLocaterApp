using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Common.Models;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces.Integrations;
using System.Text.RegularExpressions;

namespace StoreLocatorApp.Application.Services.Integrations
{
    public class RetailerService : IRetailerService
    {
        private readonly IRetailerRepository _repository;
        private readonly IShopContext _shopContext;
        private readonly IWebHostEnvironment _env;
        private readonly IMapDesignerService _mapDesignerService;
        private readonly string domain = string.Empty;

        public RetailerService(IRetailerRepository repository, IShopContext shopContext, IWebHostEnvironment env, IConfiguration configuration, IMapDesignerService mapDesignerService)
        {
            _repository = repository;
            _shopContext = shopContext;
            _env = env;
            domain = configuration.GetValue<string>("APIDomain")!;
            _mapDesignerService = mapDesignerService;
        }

        public async Task<List<RetailerMasterDTO>> GetAllRetailersAsync()
        {
            List<RetailerMaster> retailerMasters = await _repository.GetAllRetailersAsync();
            return retailerMasters.Select(MapToRetailerMasterDTO).ToList();
        }

        public async Task<RetailerMasterDTO?> GetRetailerDetailsAsync(string retailerName)
        {
            RetailerMaster? retailerMaster = await _repository.GetRetailerDetailsAsync(retailerName);
            return retailerMaster == null ? null : MapToRetailerMasterDTO(retailerMaster);
        }

        public async Task<RetailerMasterDTO?> GetRetailerDetailsAsync(int retailerMasterId)
        {
            RetailerMaster? retailerMaster = await _repository.GetRetailerDetailsAsync(retailerMasterId);
            return retailerMaster == null ? null : MapToRetailerMasterDTO(retailerMaster);
        }

        public async Task<RetailerMasterDTO> CreateRetailerAsync(RetailerMasterRequest request)
        {
            string? logoURL = await UploadImage(request.Logo, string.Empty);

            var retailerMaster = new RetailerMaster
            {
                RetailerMasterId = 0,
                Name = request.Name,
                Logo = logoURL,
                Category = request.Category,
            };

            RetailerMaster createdRetailer = await _repository.CreateReatilerAsync(retailerMaster);
            return MapToRetailerMasterDTO(createdRetailer);
        }

        public async Task<RetailerMasterDTO> UpdateRetailerAsync(RetailerMasterRequest request, string? existingLogoURL)
        {
            string? logoURL = await UploadImage(request.Logo, existingLogoURL);

            var retailerMaster = new RetailerMaster
            {
                RetailerMasterId = request.Id,
                Name = request.Name,
                Logo = logoURL,
                Category = request.Category
            };

            RetailerMaster updatedRetailer = await _repository.UpdateReatilerAsync(retailerMaster);
            return MapToRetailerMasterDTO(updatedRetailer);
        }

        public async Task<List<int>> GetRetailerShopMappingsAsync()
        {
            int shopId = _shopContext.GetShopId();
            return await _repository.GetRetailerShopMappingsAsync(shopId);
        }

        public async Task UpdateRetailerShopMappingsAsync(List<int> newRetailerIds)
        {
            int shopId = _shopContext.GetShopId();
            await _repository.UpdateRetailerShopMappingsAsync(newRetailerIds, shopId);
        }

        public async Task<List<RetailerLocationResponse>> GetRetailerLocationsAsync()
        {
            int shopId = _shopContext.GetShopId();
            return await _repository.GetRetailerLocationsAsync(shopId);
        }

        public async Task<List<RetailerLocationResponse>> GetRetailerLocationsByStateAsync()
        {
            int shopId = _shopContext.GetShopId();
            return await _repository.GetRetailerLocationsByStateAsync(shopId);
        }

        public async Task<RetailerSettings> GetRetailerSettingsAsync(int retailerId)
        {
            int shopId = _shopContext.GetShopId();
            RetailerSettings rSettings = new RetailerSettings();
            Retailer? r = await _repository.GetRetailerShopMappingsAsync(shopId, retailerId);
            List<RetailerStateMapping> states = await _repository.GetRetailerStateMappingsAsync(shopId, retailerId);

            rSettings.Id = r?.RetailerMasterId ?? 0;
            rSettings.States = states.Select(x=>x.State).ToList();
            rSettings.CustomPopupMessage = r?.CustomPopupMessage ?? string.Empty;
            rSettings.Tags = r?.Tags ?? new();
            return rSettings;
        }

        public async Task UpdateExistingRetaileSettingsAsync(RetailerSettings settings)
        {
            int shopId = _shopContext.GetShopId();
            await _repository.UpdateExistingRetaileSettingsAsync(shopId, settings.Id, settings.States, settings.Tags, settings.CustomPopupMessage);
            return;
        }

        private async Task<string?> UploadImage(IFormFile? file, string? existingLogoURL)
        {
            string? savedLogoFileName = null;
            if (file != null && file.Length > 0)
            {
                var uploadsFolder = Path.Combine(_env.WebRootPath, "Images", "Retailer");
                Directory.CreateDirectory(uploadsFolder);

                var originalFileName = Path.GetFileNameWithoutExtension(file.FileName);
                var safeName = Regex.Replace(originalFileName, @"[^a-zA-Z0-9_-]", "_");
                var extension = Path.GetExtension(file.FileName);
                var shortGuid = Guid.NewGuid().ToString("N")[..8];
                var safeFileName = $"{safeName}-{shortGuid}{extension}";
                var fullPath = Path.Combine(uploadsFolder, safeFileName);

                using (var stream = new FileStream(fullPath, FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }

                savedLogoFileName = $"/Images/Retailer/{safeFileName}";

                // Delete old logo if it exists
                if (!string.IsNullOrEmpty(existingLogoURL))
                {
                    if (existingLogoURL.StartsWith(domain, StringComparison.OrdinalIgnoreCase))
                    {
                        var relativePath = existingLogoURL.Substring(domain.Length).TrimStart('/');
                        var fullOldPath = Path.Combine(_env.WebRootPath, relativePath.Replace("/", Path.DirectorySeparatorChar.ToString()));

                        if (File.Exists(fullOldPath))
                        {
                            File.Delete(fullOldPath);
                        }
                    }
                }

            }
            return savedLogoFileName;
        }

        private RetailerMasterDTO MapToRetailerMasterDTO(RetailerMaster retailer)
        {
            return new RetailerMasterDTO
            {
                Id = retailer.RetailerMasterId,
                Name = retailer.Name,
                logo = !string.IsNullOrEmpty(retailer.Logo) ? $"{domain}{retailer.Logo}" : string.Empty,
                Category = retailer.Category
            };
        }
    }
}
