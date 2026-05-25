using Hangfire;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Serilog;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Helper;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Common.Models;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using StoreLocatorApp.Domain.Interfaces.Integrations;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace StoreLocatorApp.Application.Services.Integrations
{
    public class FaireService : IFaireService
    {
        private readonly IShopContext _shopContext;
        private readonly IFaireRepository _repository;
        private readonly IConfiguration _configuration;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IShopRepository _shopRepository;
        private readonly IAppSettingsRepository _appSettingsRepository;

        public FaireService(
            IShopContext shopContext,
            IFaireRepository repository,
            IConfiguration configuration,
            IHttpClientFactory httpClientFactory,
            IShopRepository shopRepository,
            IAppSettingsRepository appSettingsRepository)
        {
            _shopContext = shopContext;
            _repository = repository;
            _configuration = configuration;
            _httpClientFactory = httpClientFactory;
            _shopRepository = shopRepository;
            _appSettingsRepository = appSettingsRepository;
        }

        public async Task<FaireDTO?> GetFaireDetailsAsync()
        {
            int shopId = _shopContext.GetShopId();
            Faire? faire = await _repository.GetFaireDetailsAsync(shopId);
            return faire != null ? MapToFaireDto(faire) : null;
        }

        public async Task<FaireResponse> GetFaireStatus()
        {
            int shopId = _shopContext.GetShopId();
            string shopName = _shopContext.GetShopName();
            FaireResponse response = new FaireResponse();

            Faire? faire = await _repository.GetFaireDetailsAsync(shopId);

            if (faire is not null)
            {
                response.IsIntegrated = true;
                response.AuthorizationURL = string.Empty;
                response.LastSynced = faire.LastSynced;
                response.SyncType = faire.SyncType;
                response.FrequencyId = faire.SyncFrequencyMasterId;
            }
            else
            {
                response.IsIntegrated = false;
                response.AuthorizationURL = await GenerateAuthUrl(shopId, shopName);
                response.LastSynced = null;
                response.SyncType = string.Empty;
                response.FrequencyId = null;
            }
            return response;
        }

        public async Task<IActionResult> GetAccessToken(string authCode, string state)
        {
            ShopMaster? shop = await _shopRepository.GetShopByStateAsync(state);
            if (shop == null)
                return new BadRequestObjectResult("Invalid request..");

            if (shop.FaireAuthStateExpiresAt < DateTime.UtcNow)
                return new BadRequestObjectResult("State expired. Please try again.");

            int shopId = shop.ShopId;
            string shopName = shop.ShopName;

            Faire? existingToken = await _repository.GetFaireDetailsAsync(shopId);
            if (existingToken != null)
                return new BadRequestObjectResult("Access token already exists.");

            // Exchange code for access token from Faire
            var settings = new FaireOAuthSettings();
            _configuration.GetSection("Faire").Bind(settings);

            string apiDomain = _configuration.GetValue<string>("APIDomain")!;
            string callBackUrl = $"{apiDomain}{settings.RedirectPath}";

            var requestBody = new
            {
                application_token = settings.ApplicationId,
                application_secret = settings.ApplicationSecret,
                redirect_url = callBackUrl,
                scope = settings.Scopes,
                grant_type = "AUTHORIZATION_CODE",
                authorization_code = authCode
            };

            var content = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json");
            var client = new HttpClient();
            var response = await client.PostAsync(settings.AccessTokenBaseUrl, content);

            if (!response.IsSuccessStatusCode)
                return new BadRequestObjectResult("Failed to fetch access token.");

            var json = await response.Content.ReadAsStringAsync();

            using var doc = JsonDocument.Parse(json);
            JsonElement root = doc.RootElement;

            string? accessToken = root.GetProperty("access_token").GetString();

            if (string.IsNullOrEmpty(accessToken))
                return new BadRequestObjectResult("Invalid token response from Faire.");

            Faire faire = new Faire
            {
                ShopId = shopId,
                AccessToken = accessToken,
                SyncType = Constants.SYNC_MANUALLY
            };
            await _repository.SaveFaireDetailsAsync(faire);

            //start background process to fetch last 6 month order details
            DateTime startDate = DateTime.UtcNow.AddMonths(-6);
            BackgroundJob.Enqueue<IFaireSyncService>(s => s.SyncOrdersAsync(shopId, false, startDate, null));

            // Redirect to faire integration page
            List<ShopifyAppDetail> appDetails = _configuration.GetSection("Shopify:AppDetails").Get<List<ShopifyAppDetail>>()!;
            ShopifyAppDetail? app = appDetails
                .FirstOrDefault(x => x.ShopName.Equals(shopName, StringComparison.OrdinalIgnoreCase))
                ?? appDetails
                .First(x => x.ShopName.Equals(Constants.DEFAULT_SHOPNAME, StringComparison.OrdinalIgnoreCase));

            var redirectUrl = $"https://{shopName}/admin/apps/{app.AppHandle}/app/integrations?tab=faire";

            return new RedirectResult(redirectUrl);
        }

        public async Task UpdateSyncPreferenceAsync(FaireSyncUpdate request)
        {
            int shopId = _shopContext.GetShopId();
            await _repository.UpdateSyncPreferenceAsync(shopId, request.SyncType, request.FrequencyId);

            string shopName = _shopContext.GetShopName();
            string rid = HangfireJobHelper.GetFaireJobRecurringId(shopName);
            try
            {
                if (string.Equals(request.SyncType, Constants.SYNC_AUTOMATICALLY, StringComparison.InvariantCultureIgnoreCase))
                {
                    SyncFrequencyMaster? frequency = await _appSettingsRepository.GetSyncFrequencyAsync(request.FrequencyId ?? 0);
                    if (frequency is null)
                    {
                        Log.Warning($"No sync frequency found for {shopId} (rid {rid})");
                        return;
                    }
                    DateTime startDate = DateTime.UtcNow.AddMonths(-6);
                    RecurringJob.AddOrUpdate<IFaireSyncService>(
                        recurringJobId: rid,
                        methodCall: s => s.SyncOrdersAsync(shopId, true, startDate, null),
                        cronExpression: frequency.CronSetting
                    );
                }
                else
                {
                    RecurringJob.RemoveIfExists(rid);
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, $"Failed AddOrUpdateRecurringJob for shopId {shopId} (rid {rid})");
            }
        }

        // Webhook call
        public async Task<(bool success, string errorMessage)> RevokeAccessTokenAsync(int shopId, string shopName)
        {
            Faire? existingFaire = await _repository.GetFaireDetailsAsync(shopId);

            if (existingFaire is null)
                return (false, "Faire Integration details not found");

            FaireOAuthSettings settings = new FaireOAuthSettings();
            _configuration.GetSection("Faire").Bind(settings);
            var requestBody = new
            {
                application_token = settings.ApplicationId,
                application_secret = settings.ApplicationSecret,
                access_token_o_auth = existingFaire.AccessToken
            };

            StringContent content = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json");
            using var faireClient = _httpClientFactory.CreateClient("Faire");
            faireClient.DefaultRequestHeaders.Accept.Clear();
            faireClient.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
            faireClient.DefaultRequestHeaders.UserAgent.ParseAdd("StoreLocatorApp/1.0");
            var faireResponse = await faireClient.PostAsync(settings.RevokeAccessBaseUrl, content);

            string errorMessage = string.Empty;
            if (!faireResponse.IsSuccessStatusCode)
            {
                string errorContent = await faireResponse.Content.ReadAsStringAsync();
                JsonDocument errorDoc = JsonDocument.Parse(errorContent);
                JsonElement errorRoot = errorDoc.RootElement;
                errorMessage = JsonHelper.GetStringProperty(errorRoot, "message");
                return (false, errorMessage);
            }

            string successContent = await faireResponse.Content.ReadAsStringAsync();
            JsonDocument successDoc = JsonDocument.Parse(successContent);
            JsonElement successRoot = successDoc.RootElement;
            bool isSuccess = JsonHelper.GetBooleanProperty(successRoot, "success");

            if (isSuccess)
            {
                bool isDBRecordsRemoved = await _repository.RevokeAccessTokenAsync(shopId);
                RecurringJob.RemoveIfExists(HangfireJobHelper.GetFaireJobRecurringId(shopName));
            }
            return (isSuccess, errorMessage);
        }

        private async Task<string> GenerateAuthUrl(int shopId, string shopName)
        {
            // Reference - https://faire.github.io/external-api-v2-docs/#oauth
            FaireOAuthSettings settings = new FaireOAuthSettings();
            _configuration.GetSection("Faire").Bind(settings);

            string apiDomain = _configuration.GetValue<string>("APIDomain")!;
            string fullRedirectUrl = $"{apiDomain}{settings.RedirectPath}";

            string state = Guid.NewGuid().ToString("N");
            await _shopRepository.SaveFaireAuthState(shopId, state, DateTime.UtcNow.AddMinutes(settings.StateExpirationMinutes));

            var queryParams = new Dictionary<string, string>
            {
                { "applicationId", settings.ApplicationId },
                { "redirectUrl", fullRedirectUrl },
                { "state", state }
            };

            var scopeParams = settings.Scopes.Select(s => $"scope={s}");
            var query = string.Join("&", queryParams.Select(kvp => $"{kvp.Key}={Uri.EscapeDataString(kvp.Value)}").Concat(scopeParams));

            return $"{settings.AuthorizeBaseUrl}?{query}";
        }

        private FaireDTO MapToFaireDto(Faire faire)
        {
            return new FaireDTO
            {
                AccessToken = faire.AccessToken,
                LastSynced = faire.LastSynced
            };
        }
    }
}
