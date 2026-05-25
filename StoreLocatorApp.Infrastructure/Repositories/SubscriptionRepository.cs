using Hangfire;
using Microsoft.EntityFrameworkCore;
using Serilog;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Common.Models;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using StoreLocatorApp.Infrastructure.Data;
using System.Text.Json;

namespace StoreLocatorApp.Infrastructure.Repositories
{
    public class SubscriptionRepository : ISubscriptionRepository
    {
        private readonly SLContext _context;
        public SubscriptionRepository(SLContext context)
        {
            _context = context;
        }

        public async Task<List<PlanMaster>> GetPlansAsync()
        {
            return await _context.PlanMasters.AsNoTracking().ToListAsync();
        }

        public async Task<PlanMaster?> GetPlanByNameAsync(string planNname)
        {
            return await _context.PlanMasters
             .Where(x => x.PlanName.ToLower() == planNname.ToLower())
             .AsNoTracking()
             .FirstOrDefaultAsync();
        }
        public async Task<PlanMaster> CreatePlanAsync(PlanMaster model)
        {
            _context.PlanMasters.Add(model);
            await _context.SaveChangesAsync();
            return model;
        }

        public async Task<PlanMaster> UpdatePlanAsync(PlanMaster updatedPlan)
        {
            PlanMaster existingPlan = await _context.PlanMasters.FirstAsync(x => x.PlanMasterId == updatedPlan.PlanMasterId);
            existingPlan.PlanName = updatedPlan.PlanName;
            existingPlan.TrialDays = updatedPlan.TrialDays;
            existingPlan.MaxLocations = updatedPlan.MaxLocations;
            existingPlan.IsFree = updatedPlan.IsFree;
            existingPlan.SearchFilters = updatedPlan.SearchFilters;
            existingPlan.GMap = updatedPlan.GMap;
            existingPlan.BulkImport = updatedPlan.BulkImport;
            existingPlan.FaireIntegration = updatedPlan.FaireIntegration;
            existingPlan.RetailerLocations = updatedPlan.RetailerLocations;
            existingPlan.ShopifyB2BIntegrations = updatedPlan.ShopifyB2BIntegrations;
            existingPlan.PrioritySupport = updatedPlan.PrioritySupport;

            await _context.SaveChangesAsync();
            return existingPlan;
        }

        public async Task<PlanMaster?> GetPlanByIdAsync(int id)
        {
            return await _context.PlanMasters
                .Where(x => x.PlanMasterId == id)
                .AsNoTracking()
                .FirstOrDefaultAsync();
        }

        public async Task<ShopSubscription?> GetActiveSubscriptionByShopId(int shopId)
        {
            // same condition applied in GetAllLocationsAsync method in LocationRepository.cs
            return await _context.ShopSubscriptions
              .Include(x => x.Plan)
              .Where(x =>
                        x.ShopId == shopId &&
                        (x.Status == Constants.ACTIVE ||
                            x.Status == Constants.ON_TRIAL)
                     )
              .OrderByDescending(x => x.ShopSubscriptionId)
              .AsNoTracking()
              .FirstOrDefaultAsync();
        }

        public async Task SetActiveSubscriptionPlanByShopId(int shopId, int planId)
        {
            ShopSubscription? shopSubscription = await _context.ShopSubscriptions
              .Include(x => x.Plan)
              .Where(x =>
                        x.ShopId == shopId &&
                        (x.Status == Constants.ACTIVE ||
                            x.Status == Constants.ON_TRIAL)
                     )
              .OrderByDescending(x => x.ShopSubscriptionId)
              .FirstOrDefaultAsync();

            if (shopSubscription != null)
            {
                shopSubscription.PlanId = planId;
                shopSubscription.UpdatedOn = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }
        }

        public async Task UpsertSubscriptionAsync(AppSubscriptionUpdatePayload response)
        {
            ShopMaster? shop = await _context.Shops.AsNoTracking().FirstOrDefaultAsync(s => s.ShopifyShopId == response.AppSubscription.AdminGraphqlApiShopId);
            PlanMaster? plan = await GetPlanByNameAsync(response.AppSubscription.Name);

            DateTime? activationDate = string.Equals(response.AppSubscription.Status, Constants.ACTIVE, StringComparison.OrdinalIgnoreCase)
                                        ? DateTime.SpecifyKind(response.AppSubscription.CreatedAt, DateTimeKind.Utc)
                                        : null;

            if (shop is null || plan is null)
            {
                Log.Error($"Shop or Plan is not found in Subscription webhook, Payload: {JsonSerializer.Serialize(response)}");
                return;
            }

            if (response.AppSubscription.Status == Constants.ACTIVE)
            {
                if (!plan.FaireIntegration)
                {
                    Faire? faire = await _context.Faires.Where(x => x.ShopId == shop.ShopId).FirstOrDefaultAsync();
                    if (faire != null)
                    {
                        faire.SyncType = Constants.SYNC_MANUALLY;
                        faire.SyncFrequencyMasterId = null;

                        RecurringJob.RemoveIfExists(HangfireJobHelper.GetFaireJobRecurringId(shop.ShopName));
                    }
                }
                if (!plan.ShopifyB2BIntegrations)
                {
                    ShopifyB2B? shopifyB2B = await _context.ShopifyB2Bs.Where(x => x.ShopId == shop.ShopId).FirstOrDefaultAsync();
                    if (shopifyB2B != null)
                    {
                        shopifyB2B.SyncType = Constants.SYNC_MANUALLY;
                        shopifyB2B.SyncFrequencyMasterId = null;

                        RecurringJob.RemoveIfExists(HangfireJobHelper.GetShopifyB2BJobRecurringId(shop.ShopName));
                    }
                }
            }

            ShopSubscription? existingSubscription = await _context.ShopSubscriptions
                .Where(x => x.ShopifyChargeId == response.AppSubscription.AdminGraphqlApiId)
                .FirstOrDefaultAsync();

            //If new plan activate then check if default free basic plan activated then CANCELLED it
            //deactivate only if the shopifyChargeId is null, which means it is a default free plan
            if (response.AppSubscription.Status == Constants.ACTIVE && existingSubscription is null)
            {
                ShopSubscription? CurrentBasicPlan = await _context.ShopSubscriptions
                                                    .FirstOrDefaultAsync(x =>
                                                    x.ShopId == shop.ShopId
                                                    && (x.Status == Constants.ACTIVE || x.Status == Constants.ON_TRIAL)
                                                    && x.ShopifyChargeId == null);
                if (CurrentBasicPlan is not null)
                {
                    CurrentBasicPlan.Status = Constants.CANCELLED;
                    CurrentBasicPlan.UpdatedOn = DateTime.UtcNow;
                }
            }

            if (existingSubscription != null)
            {
                // If the subscription already exists, update it
                existingSubscription.Status = response.AppSubscription.Status;
                existingSubscription.UpdatedOn = DateTime.SpecifyKind(response.AppSubscription.UpdatedAt, DateTimeKind.Utc);
                existingSubscription.IsUpdatedByWebhook = true;
                existingSubscription.PlanStartDate = activationDate;
                //return;
            }
            else
            {
                ShopSubscription subscription = new ShopSubscription
                {
                    ShopId = shop.ShopId,
                    PlanId = plan.PlanMasterId,
                    ShopifyChargeId = response.AppSubscription.AdminGraphqlApiId,
                    Status = response.AppSubscription.Status,
                    PlanStartDate = activationDate,
                    CreatedOn = DateTime.SpecifyKind(response.AppSubscription.CreatedAt, DateTimeKind.Utc),
                    UpdatedOn = DateTime.SpecifyKind(response.AppSubscription.UpdatedAt, DateTimeKind.Utc),
                    IsUpdatedByWebhook = true
                };

                _context.ShopSubscriptions.Add(subscription);
            }
            await _context.SaveChangesAsync();
        }

        public async Task CancelCurrentPlanAsync(int shopId)
        {
            ShopSubscription? CurrentPlan = await _context.ShopSubscriptions
                                            .Where(x => x.ShopId == shopId
                                                                && (x.Status == Constants.ACTIVE || x.Status == Constants.ON_TRIAL)
                                                                && x.ShopifyChargeId == null)
                                            .OrderByDescending(x => x.ShopSubscriptionId)
                                            .FirstOrDefaultAsync();
            if (CurrentPlan is not null)
            {
                CurrentPlan.Status = Constants.CANCELLED;
                CurrentPlan.UpdatedOn = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }
        }

        public async Task<ShopSubscription> CreateTrialSubscriptionAsync(ShopSubscription trialSubscription)
        {
            _context.ShopSubscriptions.Add(trialSubscription);
            await _context.SaveChangesAsync();
            return trialSubscription;
        }

        public async Task<bool> RevokeTrialSubscriptionAsync(int shopId)
        {
            ShopSubscription? currentSubscription = await _context.ShopSubscriptions
                                                    .Where(x => x.ShopId == shopId
                                                            && x.Status == Constants.ON_TRIAL
                                                            && x.ShopifyChargeId == null)
                                                    .FirstOrDefaultAsync();
            if (currentSubscription != null)
            {
                currentSubscription.Status = Constants.CANCELLED;
                currentSubscription.UpdatedOn = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                PlanMaster? plan = await _context.PlanMasters.AsNoTracking().FirstOrDefaultAsync(x => x.IsFree == true);

                var subscription = new ShopSubscription
                {
                    ShopId = shopId,
                    PlanId = plan?.PlanMasterId ?? default,
                    ShopifyChargeId = null,
                    Status = Constants.ACTIVE,
                    IsUpdatedByWebhook = false,
                    PlanStartDate = DateTime.UtcNow,
                    TrialEndDate = null,
                    CreatedOn = DateTime.UtcNow,
                    UpdatedOn = DateTime.UtcNow
                };
                _context.ShopSubscriptions.Add(subscription);
                await _context.SaveChangesAsync();
                return true;
            }
            return false;
        }
    }
}
