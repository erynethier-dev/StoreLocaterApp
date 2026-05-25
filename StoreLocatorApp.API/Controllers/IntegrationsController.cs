using Hangfire;
using Microsoft.AspNetCore.Mvc;
using StoreLocatorApp.API.Attributes;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Domain.Entities;
using System.Net.Mime;

namespace StoreLocatorApp.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Produces(MediaTypeNames.Application.Json)]
    [Consumes(MediaTypeNames.Application.Json)]
    public class IntegrationsController : ControllerBase
    {
        private readonly IGMapService _gMapService;
        private readonly IFaireService _faireService;
        private readonly IShopifyB2BService _shopifyB2BService;
        private readonly IShopContext _shopContext;
        private readonly IAppSettingsService _appSettingsService;

        public IntegrationsController(IGMapService gMapService,
            IFaireService faireService,
            IShopifyB2BService shopifyB2BService,
            IShopContext shopContext,
            IAppSettingsService appSettingsService)
        {
            _gMapService = gMapService;
            _faireService = faireService;
            _shopifyB2BService = shopifyB2BService;
            _shopContext = shopContext;
            _appSettingsService = appSettingsService;
        }

        /// <summary>
        /// Retrieves the Google Maps API key details.
        /// </summary>
        /// <returns>
        /// Returns a <see cref="GMapDTO"/> containing the API key if found; otherwise, a 404 Not Found response.
        /// </returns>
        /// <response code="200">Returns the Google Maps API key.</response>
        /// <response code="404">If the API key is not found.</response>
        [HttpGet("GMap")]
        [RequireFeature(nameof(PlanMaster.GMap))]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(GMapDTO))]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<GMapDTO>> GetGMap()
        {
            GMapDTO? result = await _gMapService.GetGMapKeyAsync();
            if (result == null)
                return NotFound("Google Map Key not found.");

            return Ok(result);
        }

        /// <summary>
        /// Updates or creates the Google Maps API key.
        /// </summary>
        /// <param name="model">The <see cref="GMapDTO"/> containing the new API key value.</param>
        /// <returns>
        /// Returns the updated <see cref="GMapDTO"/> if successful; otherwise, a 400 Bad Request response.
        /// </returns>
        /// <response code="200">Returns the updated Google Maps API key.</response>
        /// <response code="400">If the API key is missing or invalid.</response>
        [HttpPut("GMap")]
        [RequireFeature(nameof(PlanMaster.GMap))]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(GMapDTO))]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<GMapDTO>> UpdateGMap([FromBody] GMapDTO model)
        {
            if (string.IsNullOrEmpty(model.ApiKey))
                return BadRequest("API Key not found.");

            GMapDTO result = await _gMapService.UpsertGMapKeyAsync(model.ApiKey);

            return Ok(result);
        }

        /// <summary>
        /// Retrieves the Faire integration status for the current shop.
        /// </summary>
        /// <returns>
        /// Returns a <see cref="FaireResponse"/> containing integration status, 
        /// authorization URL (if not integrated), and last synced time.
        /// </returns>
        /// <response code="200">Returns the Faire integration status</response>
        [HttpGet("Faire/status")]
        [RequireFeature(nameof(PlanMaster.FaireIntegration))]
        public async Task<ActionResult<FaireResponse>> GetFaireStatus()
        {
            FaireResponse response = await _faireService.GetFaireStatus();
            return Ok(response);
        }

        /// <summary>
        /// Revokes the Faire access token for the currently connected shop.
        /// </summary>
        /// <remarks>
        /// This endpoint calls the Faire API to revoke the current access token.
        /// </remarks>
        /// <returns>
        /// Returns a JSON result indicating whether the revocation was successful and an optional error message.
        /// </returns>
        /// <response code="200">Returns success status and message</response>
        [HttpDelete("Faire/revoke-access")]
        [RequireFeature(nameof(PlanMaster.FaireIntegration))]
        public async Task<ActionResult> RevokeFaireAccessToken()
        {
            int shopId = _shopContext.GetShopId();
            string shopName = _shopContext.GetShopName();
            var (isSuccess, errorMessage) = await _faireService.RevokeAccessTokenAsync(shopId, shopName);

            return Ok(new { success = isSuccess, message = errorMessage });
        }

        /// <summary>
        /// Updates the existing Faire integration sync preference.
        /// </summary>
        /// <param name="request">The updated Faire integration sync preference.</param>
        /// <returns>The updated <see cref="FaireSyncUpdate"/> if successful; otherwise, NotFound if no existing integration is found.</returns>
        [HttpPut("Faire/Update-sync-preference")]
        [RequireFeature(nameof(PlanMaster.FaireIntegration))]
        public async Task<ActionResult> UpdateFaireSyncPreference(FaireSyncUpdate request)
        {
            FaireDTO? existingFaireIntegration = await _faireService.GetFaireDetailsAsync();
            if (existingFaireIntegration is null)
                return NotFound("Faire integration not found");

            string? syncType = request.SyncType?.Trim();
            if (string.Equals(syncType, Constants.SYNC_MANUALLY, StringComparison.OrdinalIgnoreCase))
            {
                request.FrequencyId = null;
            }
            else if (string.Equals(syncType, Constants.SYNC_AUTOMATICALLY, StringComparison.OrdinalIgnoreCase))
            {
                if (request.FrequencyId == null || request.FrequencyId <= 0)
                    return BadRequest("FrequencyId must be > 0 when SyncType is Automatically.");
            }
            else
            {
                return BadRequest($"SyncType must be either '{Constants.SYNC_MANUALLY}' or '{Constants.SYNC_AUTOMATICALLY}'.");
            }

            await _faireService.UpdateSyncPreferenceAsync(request);
            return NoContent();
        }

        /// <summary>
        /// Resynchronizes Faire locations for the given shop based on the specified date range.
        /// </summary>
        /// <param name="request">Request object containing the start and end date for the sync.</param>
        /// <returns>
        /// A response indicating whether the resync was successful.
        /// Returns HTTP 400 if the input date range is invalid.
        /// </returns>
        /// <response code="200">Sync operation completed successfully.</response>
        /// <response code="400">Invalid date range provided (e.g., StartDate is after EndDate).</response>
        [HttpPost("Faire/resync")]
        [RequireFeature(nameof(PlanMaster.FaireIntegration))]
        public async Task<ActionResult> ResyncFaireLocations(ResyncRequest request)
        {
            FaireDTO? existingFaireIntegration = await _faireService.GetFaireDetailsAsync();
            if (existingFaireIntegration is null)
                return NotFound("Faire integration not found");

            if (request.StartDate > request.EndDate)
            {
                return BadRequest(new { success = false, message = "Start date must be earlier than or equal to end date." });
            }
            int shopId = _shopContext.GetShopId();
            BackgroundJob.Enqueue<IFaireSyncService>(s => s.SyncOrdersAsync(shopId, false, request.StartDate, request.EndDate));
            return Ok(new { success = true, message = string.Empty });
        }

        /// <summary>
        /// Retrieves the Shopify B2B integration details.
        /// </summary>
        /// <returns>The <see cref="ShopifyB2BDTO"/> if found; otherwise, NotFound.</returns>
        [HttpGet("ShopifyB2B")]
        [RequireFeature(nameof(PlanMaster.ShopifyB2BIntegrations))]
        public async Task<ActionResult<ShopifyB2BDTO>> GetShopifyB2BDetails()
        {
            ShopifyB2BDTO? result = await _shopifyB2BService.GetShopifyB2BDetailsAsync();
            if (result is null)
                return NotFound("ShopifyB2B integration not found");
            return Ok(result);
        }

        /// <summary>
        /// Integrates the application with Shopify B2B.
        /// </summary>
        /// <param name="request">The Shopify B2B integration details.</param>
        /// <returns>The created <see cref="ShopifyB2BDTO"/> if successful; otherwise, BadRequest if integration already exists.</returns>
        [HttpPost("ShopifyB2B")]
        [RequireFeature(nameof(PlanMaster.ShopifyB2BIntegrations))]
        public async Task<ActionResult<ShopifyB2BDTO>> IntegrateShopifyB2B(ShopifyB2BDTO request)
        {
            ShopifyB2BDTO? existingB2BIntegration = await _shopifyB2BService.GetShopifyB2BDetailsAsync();
            if (existingB2BIntegration is not null)
                return BadRequest(new { success = false, message = "Integration already exists." });

            ShopifyB2BDTO result = await _shopifyB2BService.IntegrateShopifyB2BAsync(request);
            return CreatedAtAction(nameof(GetShopifyB2BDetails), new { }, result);
        }

        /// <summary>
        /// Updates the existing Shopify B2B integration details.
        /// </summary>
        /// <param name="request">The updated Shopify B2B integration details.</param>
        /// <returns>The updated <see cref="ShopifyB2BDTO"/> if successful; otherwise, NotFound if no existing integration is found.</returns>
        [HttpPut("ShopifyB2B")]
        [RequireFeature(nameof(PlanMaster.ShopifyB2BIntegrations))]
        public async Task<ActionResult<ShopifyB2BDTO>> UpdateShopifyB2B(ShopifyB2BDTO request)
        {
            ShopifyB2BDTO? existingB2BIntegration = await _shopifyB2BService.GetShopifyB2BDetailsAsync();
            if (existingB2BIntegration is null)
                return NotFound("ShopifyB2B integration not found");

            string? syncType = request.SyncType?.Trim();
            if (string.Equals(syncType, Constants.SYNC_MANUALLY, StringComparison.OrdinalIgnoreCase))
            {
                request.FrequencyId = null;
            }
            else if (string.Equals(syncType, Constants.SYNC_AUTOMATICALLY, StringComparison.OrdinalIgnoreCase))
            {
                if (request.FrequencyId == null || request.FrequencyId <= 0)
                    return BadRequest("FrequencyId must be > 0 when SyncType is Automatically.");
            }
            else
            {
                return BadRequest($"SyncType must be either '{Constants.SYNC_MANUALLY}' or '{Constants.SYNC_AUTOMATICALLY}'.");
            }

            ShopifyB2BDTO result = await _shopifyB2BService.UpdateShopifyB2BAsync(request);
            return Ok(result);
        }

        /// <summary>
        /// Revokes the access of the existing Shopify B2B integration.
        /// </summary>
        /// <returns>A result indicating whether the operation was successful.</returns>
        [HttpDelete("ShopifyB2B/revoke-access")]
        [RequireFeature(nameof(PlanMaster.ShopifyB2BIntegrations))]
        public async Task<ActionResult> RevokeShopifyB2BAccess()
        {
            ShopifyB2BDTO? existingB2BIntegration = await _shopifyB2BService.GetShopifyB2BDetailsAsync();
            if (existingB2BIntegration is null)
                return NotFound("ShopifyB2B integration not found");

            var (isSuccess, errorMessage) = await _shopifyB2BService.RevokeShopifyB2BAccessAsync();
            return Ok(new { success = isSuccess, message = errorMessage });
        }

        /// <summary>
        /// Initiates re-synchronization of Shopify B2B orders within the specified date range.
        /// </summary>
        /// <param name="request">The request containing start and end dates for resync.</param>
        /// <returns>Ok if the resync is initiated; BadRequest if the date range is invalid.</returns>
        [HttpPost("ShopifyB2B/resync")]
        [RequireFeature(nameof(PlanMaster.ShopifyB2BIntegrations))]
        public IActionResult ResyncShopifyB2BOrders(ResyncRequest request)
        {
            if (request.StartDate > request.EndDate)
            {
                return BadRequest(new { success = false, message = "Start date must be earlier than or equal to end date." });
            }

            int shopId = _shopContext.GetShopId();
            BackgroundJob.Enqueue<IShopifyB2BSyncService>(s => s.SyncOrdersAsync(shopId, false, request.StartDate, request.EndDate));
            return Ok(new { success = true });
        }

        /// <summary>
        /// Gets the list of available sync frequencies.
        /// </summary>
        [HttpGet("Sync-frequencies")]
        public async Task<IActionResult> GetSyncFrequencies()
        {
            List<SyncFrequencyMasterDTO> frequencies = await _appSettingsService.GetSyncFrequenciesAsync();
            return Ok(frequencies);
        }
    }
}
