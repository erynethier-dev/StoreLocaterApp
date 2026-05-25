using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Serilog;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Helper;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Common.Models;
using System.Net.Mime;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace StoreLocatorApp.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Produces(MediaTypeNames.Application.Json)]
    [Consumes(MediaTypeNames.Application.Json)]
    [ApiExplorerSettings(IgnoreApi = true)] // hides from Swagger
    public class WebhooksController : ControllerBase
    {
        private readonly IConfiguration _configuration;
        private readonly ISubscriptionService _subscriptionService;
        private readonly IShopService _shopService;
        private readonly IFaireService _faireService;

        public WebhooksController(IConfiguration configuration, ISubscriptionService subscriptionService, IShopService shopService, IFaireService faireService)
        {
            _configuration = configuration;
            _subscriptionService = subscriptionService;
            _shopService = shopService;
            _faireService = faireService;
        }

        /// <summary>
        /// Handles updates to a shop's subscription status as delivered by the Shopify subscription update webhook.
        /// </summary>
        [HttpPost("subscription/update")]
        public async Task<IActionResult> UpdateShopSubscription()
        {
            (bool isValidShop, string apiSecret) = ValidateShop(Request);
            if (!isValidShop)
            {
                return Unauthorized();
            }

            var (isValid, body) = await ReadAndVerifyAsync(Request, apiSecret);
            if (!isValid || string.IsNullOrEmpty(body))
                return Unauthorized();

            Log.Warning($"Subscription Webhook Payload: {body}");
            AppSubscriptionUpdatePayload payload = JsonSerializer.Deserialize<AppSubscriptionUpdatePayload>(body)!;

            await _subscriptionService.UpsertSubscriptionAsync(payload);

            return Ok();
        }


        /// <summary>
        /// Processes the app/uninstalled webhook from Shopify and performs cleanup for the uninstalled shop.
        /// </summary>
        [HttpPost("app/uninstall")]
        public async Task<IActionResult> UninstallApp()
        {
            (bool isValidShop, string apiSecret) = ValidateShop(Request);
            if (!isValidShop)
            {
                return Unauthorized();
            }

            var (isValid, body) = await ReadAndVerifyAsync(Request, apiSecret);
            if (!isValid || string.IsNullOrEmpty(body))
                return Unauthorized();

            JsonDocument doc = JsonDocument.Parse(body);
            JsonElement root = doc.RootElement;
            string shopdomain = JsonHelper.GetStringProperty(root, "myshopify_domain");

            ShopDTO? shop = await _shopService.GetShopAsync(shopdomain);
            if (shop is null)
                return Ok();

            // Before deleting the shop, revoke faire access token
            var (isSuccess, errorMessage) = await _faireService.RevokeAccessTokenAsync(shop.ShopId, shop.ShopName);
            await _shopService.RemoveShopDetailsAsync(shopdomain);

            return Ok();
        }

        /// <summary>
        /// Processes the customers/data_request webhook from Shopify.
        /// </summary>
        [HttpPost("customer-data-request")]
        public async Task<IActionResult> CustomerDataRequest()
        {
            (bool isValidShop, string apiSecret) = ValidateShop(Request);
            if (!isValidShop)
            {
                return Unauthorized();
            }

            var (isValid, body) = await ReadAndVerifyAsync(Request, apiSecret);
            if (!isValid || string.IsNullOrEmpty(body))
                return Unauthorized();

            return Ok();
        }

        /// <summary>
        /// Processes the customers/redact webhook from Shopify.
        /// </summary>
        [HttpPost("customer-redact")]
        public async Task<IActionResult> CustomerDataRedact()
        {
            (bool isValidShop, string apiSecret) = ValidateShop(Request);
            if (!isValidShop)
            {
                return Unauthorized();
            }

            var (isValid, body) = await ReadAndVerifyAsync(Request, apiSecret);
            if (!isValid || string.IsNullOrEmpty(body))
                return Unauthorized();

            return Ok();
        }

        /// <summary>
        /// Processes the shop/redact webhook from Shopify.
        /// </summary>
        [HttpPost("shop-redact")]
        public async Task<IActionResult> ShopRedact()
        {
            (bool isValidShop, string apiSecret) = ValidateShop(Request);
            if (!isValidShop)
            {
                return Unauthorized();
            }

            (bool isValid, string? body) = await ReadAndVerifyAsync(Request, apiSecret);
            if (!isValid || string.IsNullOrEmpty(body))
                return Unauthorized();

            return Ok();
        }

        private (bool valid, string apiSecret) ValidateShop(HttpRequest request)
        {
            if (!request.Headers.TryGetValue("X-Shopify-Shop-Domain", out var shopNameValues))
                return (false, string.Empty);

            string shopName = shopNameValues.ToString();

            //check 1
            //valid hostname - ends with myshopify.com and does not contain characters other than letters (a-z), numbers (0-9), dots, and hyphens.
            if (!System.Text.RegularExpressions.Regex.IsMatch(shopName, @"^[a-z\d_.-]+[.]myshopify[.]com$"))
            {
                return (false, string.Empty);
            }

            //check 2
            //Verify HMAC
            List<ShopifyAppDetail> appDetails = _configuration.GetSection("Shopify:AppDetails").Get<List<ShopifyAppDetail>>()!;
            ShopifyAppDetail? app = appDetails
                .FirstOrDefault(x => x.ShopName.Equals(shopName, StringComparison.OrdinalIgnoreCase))
                ?? appDetails
                .FirstOrDefault(x => x.ShopName.Equals(Constants.DEFAULT_SHOPNAME, StringComparison.OrdinalIgnoreCase));

            if (app is null)
                return (false, string.Empty);

            return (true, app.ApiSecret);
        }

        private async Task<(bool valid, string? body)> ReadAndVerifyAsync(HttpRequest request, string apiSecret)
        {
            // 1. Grab HMAC sent by Shopify
            if (!request.Headers.TryGetValue("X-Shopify-Hmac-Sha256", out var hmacHeader))
                return (false, null);

            // 2. Read raw body
            string body;
            using (var reader = new StreamReader(request.Body))
            {
                body = await reader.ReadToEndAsync();
            }

            // 3. Compute our own HMAC
            var secretBytes = Encoding.UTF8.GetBytes(apiSecret);
            using var hmac = new HMACSHA256(secretBytes);
            var hashBytes = hmac.ComputeHash(Encoding.UTF8.GetBytes(body));
            var hashBase64 = Convert.ToBase64String(hashBytes);

            return (hashBase64.Equals(hmacHeader, StringComparison.OrdinalIgnoreCase), body);
        }
    }
}
