
using Microsoft.AspNetCore.Mvc;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Common.Models;

namespace StoreLocatorApp.Application.Interfaces
{
    public interface ISubscriptionService
    {
        Task<List<PlanMasterDTO>> GetPlansAsync();
        Task<PlanMasterDTO?> GetPlanByNameAsync(string planNname);
        Task<PlanMasterDTO?> GetPlanByIdAsync(int planId);
        Task<PlanMasterDTO> CreatePlanAsync(PlanMasterDTO model);
        Task<PlanMasterDTO> UpdatePlanAsync(PlanMasterDTO model);
        Task UpsertSubscriptionAsync(AppSubscriptionUpdatePayload webhookResponse);
        Task<ShopSubscriptionDTO?> GetSubscriptionDetailsAsync();
        Task SetSubscriptionDetailsAsync(int planId);
        Task<TrialSubscriptionDTO> AccessTrialSubscriptionAsync(TrialSubscriptionDTO subscription);
        Task<bool> RevokeTrialSubscriptionAsync(int shopId);
        string GetManagePlansURL();
    }
}
