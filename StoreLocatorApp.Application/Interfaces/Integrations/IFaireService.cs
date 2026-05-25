using Microsoft.AspNetCore.Mvc;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Domain.Entities;

namespace StoreLocatorApp.Application.Interfaces.Integrations
{
    public interface IFaireService
    {
        Task<FaireResponse> GetFaireStatus();
        Task<IActionResult> GetAccessToken(string authCode, string state);
        Task<(bool success, string errorMessage)> RevokeAccessTokenAsync(int shopId, string shopName);
        Task<FaireDTO?> GetFaireDetailsAsync();
        Task UpdateSyncPreferenceAsync(FaireSyncUpdate request);
    }
}
