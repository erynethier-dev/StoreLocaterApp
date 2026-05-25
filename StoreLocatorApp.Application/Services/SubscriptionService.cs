using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore.Metadata.Internal;
using Microsoft.Extensions.Configuration;
using Serilog;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Common.Models;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using System;
using System.Collections.Generic;
using System.Numerics;
using System.Text;
using System.Text.Json;
using static Microsoft.EntityFrameworkCore.DbLoggerCategory;

namespace StoreLocatorApp.Application.Services
{
    public class SubscriptionService : ISubscriptionService
    {
        private readonly ISubscriptionRepository _repository;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IShopContext _shopContext;
        private readonly IConfiguration _configuration;
        private readonly IShopService _shopService;
        public SubscriptionService(ISubscriptionRepository repository, IHttpClientFactory httpClientFactory, IShopContext shopContext, IConfiguration configuration, IShopService shopService)
        {
            _repository = repository;
            _httpClientFactory = httpClientFactory;
            _shopContext = shopContext;
            _configuration = configuration;
            _shopService = shopService;
        }

        public string GetManagePlansURL()
        {
            string shopName = _shopContext.GetShopName();

            List<ShopifyAppDetail> appDetails = _configuration.GetSection("Shopify:AppDetails").Get<List<ShopifyAppDetail>>()!;
            ShopifyAppDetail? app = appDetails
                .FirstOrDefault(x => x.ShopName.Equals(shopName, StringComparison.OrdinalIgnoreCase))
                ?? appDetails
                .FirstOrDefault(x => x.ShopName.Equals(Constants.DEFAULT_SHOPNAME, StringComparison.OrdinalIgnoreCase));

            string shopHandle = shopName.Split(new[] { ".myshopify.com" }, StringSplitOptions.None)[0];
            return $"https://admin.shopify.com/store/{shopHandle}/charges/{app?.AppHandle}/pricing_plans";
        }

        public async Task<List<PlanMasterDTO>> GetPlansAsync()
        {
            List<PlanMaster> plans = await _repository.GetPlansAsync();
            return plans.Select(MapToPlanMaterDTO).ToList();
        }

        public async Task<PlanMasterDTO?> GetPlanByIdAsync(int planId)
        {
            PlanMaster? plan = await _repository.GetPlanByIdAsync(planId);
            return plan != null ? MapToPlanMaterDTO(plan) : null;
        }

        public async Task<PlanMasterDTO?> GetPlanByNameAsync(string planNname)
        {
            PlanMaster? plan = await _repository.GetPlanByNameAsync(planNname);
            return plan != null ? MapToPlanMaterDTO(plan) : null;
        }

        public async Task<PlanMasterDTO> CreatePlanAsync(PlanMasterDTO model)
        {
            model.Id = 0;
            PlanMaster plan = await _repository.CreatePlanAsync(MapToPlanMater(model));
            return MapToPlanMaterDTO(plan);
        }

        public async Task<PlanMasterDTO> UpdatePlanAsync(PlanMasterDTO model)
        {
            PlanMaster updatedPlan = await _repository.UpdatePlanAsync(MapToPlanMater(model));
            return MapToPlanMaterDTO(updatedPlan);
        }

        public async Task<ShopSubscriptionDTO?> GetSubscriptionDetailsAsync()
        {
            int shopId = _shopContext.GetShopId();
            ShopSubscription? subscription = await _repository.GetActiveSubscriptionByShopId(shopId);
            return subscription != null ? MapToShopSubscriptionDTO(subscription) : null;
        }

        public async Task SetSubscriptionDetailsAsync(int planId)
        {
            int shopId = _shopContext.GetShopId();
            await _repository.SetActiveSubscriptionPlanByShopId(shopId, planId);
        }

        // call by webhook only
        public async Task UpsertSubscriptionAsync(AppSubscriptionUpdatePayload response)
        {
            await _repository.UpsertSubscriptionAsync(response);
        }

        public async Task<TrialSubscriptionDTO> AccessTrialSubscriptionAsync(TrialSubscriptionDTO subscription)
        {
            ShopDTO shop = await _shopService.GetShopAsync(subscription.ShopId);

            ShopSubscription? currentSubscription = await _repository.GetActiveSubscriptionByShopId(shop.ShopId);

            // Cancel current active subscription if any
            if (!string.IsNullOrEmpty(currentSubscription?.ShopifyChargeId))
            {
                bool IsProrate = _configuration.GetValue<bool>("SubscriptionSettings:IsProrate")!;

                string graphqlEndPoint = _configuration.GetValue<string>("Shopify:GraphqlEndpoint")!;
                string shopifyEndpoint = $"https://{shop.ShopName}{graphqlEndPoint}";
                var payload = new
                {
                    query = @"
                        mutation AppSubscriptionCancel($id: ID!, $prorate: Boolean) {
                          appSubscriptionCancel(id: $id, prorate: $prorate) {
                            userErrors { field message }
                            appSubscription { id status }
                          }
                        }",
                    variables = new
                    {
                        id = currentSubscription.ShopifyChargeId,
                        prorate = IsProrate
                    }
                };

                string accessToken = subscription.AccessToken ?? shop.AccessToken;
                using var shopifyClient = _httpClientFactory.CreateClient("ShopifySubscription");
                shopifyClient.DefaultRequestHeaders.Add("X-Shopify-Access-Token", accessToken);
                StringContent content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                HttpResponseMessage shopifyResponse = await shopifyClient.PostAsync(shopifyEndpoint, content);

                shopifyResponse.EnsureSuccessStatusCode();
            }

            // Cancel current basic/Trial plan
            await _repository.CancelCurrentPlanAsync(shop.ShopId);

            ShopSubscription trialSubscription = new ShopSubscription
            {
                ShopId = subscription.ShopId,
                PlanId = subscription.PlanId,
                Status = Constants.ON_TRIAL,
                PlanStartDate = DateTime.UtcNow,
                TrialEndDate = subscription.TrialEndDate,
                CreatedOn = DateTime.UtcNow,
                UpdatedOn = DateTime.UtcNow,
                IsUpdatedByWebhook = false
            };

            ShopSubscription createdShopSubscription = await _repository.CreateTrialSubscriptionAsync(trialSubscription);
            return new TrialSubscriptionDTO
            {
                SubscriptionId = createdShopSubscription.ShopSubscriptionId,
                PlanId = createdShopSubscription.PlanId,
                ShopId = createdShopSubscription.ShopId,
                TrialEndDate = createdShopSubscription.TrialEndDate
            };
        }

        public async Task<bool> RevokeTrialSubscriptionAsync(int shopId)
        {
            return await _repository.RevokeTrialSubscriptionAsync(shopId);
        }

        private PlanMasterDTO MapToPlanMaterDTO(PlanMaster entity)
        {
            return new PlanMasterDTO
            {
                Id = entity.PlanMasterId,
                PlanName = entity.PlanName,
                TrialDays = entity.TrialDays,
                MaxLocations = entity.MaxLocations,
                IsFree = entity.IsFree,
                SearchFilters = entity.SearchFilters,
                GMap = entity.GMap,
                BulkImport = entity.BulkImport,
                FaireIntegration = entity.FaireIntegration,
                RetailerLocations = entity.RetailerLocations,
                ShopifyB2BIntegrations = entity.ShopifyB2BIntegrations,
                PrioritySupport = entity.PrioritySupport
            };
        }

        private PlanMaster MapToPlanMater(PlanMasterDTO dto)
        {
            return new PlanMaster
            {
                PlanMasterId = dto.Id,
                PlanName = dto.PlanName,
                TrialDays = dto.TrialDays,
                MaxLocations = dto.MaxLocations,
                IsFree = dto.IsFree,
                SearchFilters = dto.SearchFilters,
                GMap = dto.GMap,
                BulkImport = dto.BulkImport,
                FaireIntegration = dto.FaireIntegration,
                RetailerLocations = dto.RetailerLocations,
                ShopifyB2BIntegrations = dto.ShopifyB2BIntegrations,
                PrioritySupport = dto.PrioritySupport
            };
        }

        private ShopSubscriptionDTO MapToShopSubscriptionDTO(ShopSubscription entity)
        {
            return new ShopSubscriptionDTO
            {
                PlanId = entity.PlanId,
                Status = entity.Status,
                PlanStartDate = entity.PlanStartDate,
                TrialEndDate = entity.TrialEndDate,
                CreatedOn = entity.CreatedOn,
                UpdatedOn = entity.UpdatedOn,
                Plan = entity.Plan != null ? new PlanMasterDTO
                {
                    Id = entity.Plan.PlanMasterId,
                    PlanName = entity.Plan.PlanName,
                    TrialDays = entity.Plan.TrialDays,
                    MaxLocations = entity.Plan.MaxLocations,
                    IsFree = entity.Plan.IsFree,
                    SearchFilters = entity.Plan.SearchFilters,
                    GMap = entity.Plan.GMap,
                    BulkImport = entity.Plan.BulkImport,
                    FaireIntegration = entity.Plan.FaireIntegration,
                    RetailerLocations = entity.Plan.RetailerLocations,
                    ShopifyB2BIntegrations = entity.Plan.ShopifyB2BIntegrations,
                    PrioritySupport = entity.Plan.PrioritySupport
                } : null
            };
        }
    }
}
