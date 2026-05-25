using StoreLocatorApp.Common.Models;
using StoreLocatorApp.Domain.Entities;

namespace StoreLocatorApp.Domain.Interfaces
{
    public interface ISubscriptionRepository
    {
        Task<List<PlanMaster>> GetPlansAsync();
        Task<PlanMaster?> GetPlanByNameAsync(string planNname);
        Task<PlanMaster> CreatePlanAsync(PlanMaster model);
        Task<PlanMaster> UpdatePlanAsync(PlanMaster model);
        Task<PlanMaster?> GetPlanByIdAsync(int id);
        Task<ShopSubscription?> GetActiveSubscriptionByShopId(int shopId);
        Task SetActiveSubscriptionPlanByShopId(int shopId, int planId);
        Task UpsertSubscriptionAsync(AppSubscriptionUpdatePayload webhookPayload);
        Task CancelCurrentPlanAsync(int shopId);
        Task<ShopSubscription> CreateTrialSubscriptionAsync(ShopSubscription trialSubscription);
        Task<bool> RevokeTrialSubscriptionAsync(int shopId);
    }
}
