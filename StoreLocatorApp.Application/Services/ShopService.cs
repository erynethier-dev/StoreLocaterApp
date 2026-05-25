using Microsoft.Extensions.Configuration;
using Microsoft.Identity.Client;
using Serilog;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Services
{
    public class ShopService : IShopService
    {
        private readonly IShopRepository _repository;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _configuration;
        public ShopService(IShopRepository repository, IHttpClientFactory httpClientFactory, IConfiguration configuration)
        {
            _repository = repository;
            _httpClientFactory = httpClientFactory;
            _configuration = configuration;
        }

        public async Task<ShopDTO?> GetShopAsync(string shopName)
        {
            ShopMaster? shop = await _repository.GetShopAsync(shopName);
            return shop is not null ? MapToDTO(shop) : null;
        }

        public async Task<ShopDTO> GetShopAsync(int shopId)
        {
            ShopMaster shop = await _repository.GetShopAsync(shopId);
            return MapToDTO(shop);
        }

        public async Task<ShopDTO> UpdateShopAsync(ShopDTO shopDTO)
        {
            ShopMaster shop = await _repository.UpdateShopAsync(MapToEntity(shopDTO, null));
            return MapToDTO(shop);
        }

        public async Task<ShopDTO> CreateShopAsync(ShopDTO shopDTO, ShopSubscription? subscription)
        {
            bool isProdEnv = _configuration.GetValue<bool>("isProduction")!;
            if (isProdEnv)
            {
                (shopDTO.ShopifyShopId, shopDTO.Email) = await GetShopifyShopDetailsAsync(shopDTO.AccessToken, shopDTO.ShopName);
            }
            ShopMaster shop = await _repository.CreateShopAsync(MapToEntity(shopDTO, subscription));
            return MapToDTO(shop);
        }

        public async Task RemoveShopDetailsAsync(string shopName)
        {
            await _repository.RemoveShopDetailsAsync(shopName);
        }

        //TODO: Temp
        public async Task<string> UpdateShopifyShopId()
        {
            List<ShopMaster> shops = await _repository.GetShopsWithoutShopifyIdAsync();
            string retVal = string.Empty;
            foreach (ShopMaster shop in shops)
            {
                try
                {
                    bool isProdEnv = _configuration.GetValue<bool>("isProduction")!;
                    if (isProdEnv)
                    {
                        (shop.ShopifyShopId, shop.Email) = await GetShopifyShopDetailsAsync(shop.AccessToken, shop.ShopName);
                    }
                    await _repository.UpdateShopifyShopIdAsync(shop);
                }
                catch (Exception ex)
                {
                    Log.Error(ex, $"Error during Update Shopify ShopId by admin endpoint: Error: {ex.Message}");
                    retVal += ex.Message + ";;";
                }
            }
            return string.IsNullOrEmpty(retVal) ? "success" : retVal;
        }

        private async Task<(string? id, string? email)> GetShopifyShopDetailsAsync(string accessToken, string shopName)
        {
            var payload = new
            {
                query = @"query { 
                            shop { 
                                id
                                email
                            }
                        }"
            };

            string graphqlEndPoint = _configuration.GetValue<string>("Shopify:GraphqlEndpoint")!;
            string shopifyEndpoint = $"https://{shopName}{graphqlEndPoint}";

            using var shopifyClient = _httpClientFactory.CreateClient("ShopifySubscription");
            shopifyClient.DefaultRequestHeaders.Add("X-Shopify-Access-Token", accessToken);
            StringContent content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
            HttpResponseMessage shopifyResponse = await shopifyClient.PostAsync(shopifyEndpoint, content);

            shopifyResponse.EnsureSuccessStatusCode();

            string resBody = await shopifyResponse.Content.ReadAsStringAsync();
            using var jsonDoc = JsonDocument.Parse(resBody);

            var shopElement = jsonDoc.RootElement
                            .GetProperty("data")
                            .GetProperty("shop");

            string? id = shopElement.GetProperty("id").GetString();
            string? email = shopElement.GetProperty("email").GetString();

            if (string.IsNullOrEmpty(id))
            {
                Log.Error($"Shopify Shop ID is null or empty in response from Shopify for shop: {shopName}");
                throw new Exception($"Shopify Shop ID is null or empty in response from Shopify for shop: {shopName}");
            }
            return (id, email);
        }

        private ShopDTO MapToDTO(ShopMaster shopMaster)
        {
            return new ShopDTO
            {
                ShopId = shopMaster.ShopId,
                ShopName = shopMaster.ShopName,
                AccessToken = shopMaster.AccessToken,
                CreatedAt = shopMaster.CreatedAt,
                LastUpdated = shopMaster.LastUpdated,
                IsDeleted = shopMaster.IsDeleted,
                Email = shopMaster.Email
            };
        }

        private ShopMaster MapToEntity(ShopDTO shopDTO, ShopSubscription? subscription)
        {
            return new ShopMaster
            {
                ShopId = shopDTO.ShopId,
                ShopName = shopDTO.ShopName,
                AccessToken = shopDTO.AccessToken,
                CreatedAt = shopDTO.CreatedAt,
                LastUpdated = shopDTO.LastUpdated,
                IsDeleted = shopDTO.IsDeleted,
                ShopifyShopId = shopDTO.ShopifyShopId,
                Email = shopDTO.Email,
                ShopSubscriptions = subscription != null ? new List<ShopSubscription> { subscription } : null
            };
        }
    }
}
