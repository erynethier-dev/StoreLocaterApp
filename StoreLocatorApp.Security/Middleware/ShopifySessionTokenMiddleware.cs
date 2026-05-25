using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Serilog;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Helper;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Common.Models;
using StoreLocatorApp.Domain.Entities;
using System.Collections.Concurrent;
using System.IdentityModel.Tokens.Jwt;
using System.Text;
using System.Text.Json;

namespace StoreLocatorApp.Security.Middleware
{
    public class ShopifySessionTokenMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly IServiceScopeFactory _serviceScopeFactory;
        private readonly IConfiguration _config;

        private static readonly ConcurrentDictionary<string, SemaphoreSlim> _shopLocks
       = new ConcurrentDictionary<string, SemaphoreSlim>(StringComparer.OrdinalIgnoreCase);

        public ShopifySessionTokenMiddleware(RequestDelegate next, IConfiguration configuration, IServiceScopeFactory serviceScopeFactory)
        {
            _next = next;
            _serviceScopeFactory = serviceScopeFactory;
            _config = configuration;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                // Look for the session token in the Authorization header.
                string authHeader = context.Request.Headers["Authorization"]!;
                if (string.IsNullOrEmpty(authHeader) || !authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
                {
                    context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    await context.Response.WriteAsync("Unauthorize request.");
                    return;
                }

                string token = authHeader.Substring("Bearer ".Length).Trim();

                string? shopDomain = string.Empty;
                string shopName = string.Empty;
                List<ShopifyAppDetail> appDetails = _config.GetSection("Shopify:AppDetails").Get<List<ShopifyAppDetail>>()!;

                bool isProdEnv = _config.GetValue<bool>("isProduction")!;
                string referer = context.Request.Headers["Referer"].ToString();
                bool isSwagger = !string.IsNullOrEmpty(referer) && referer.Contains("/swagger", StringComparison.OrdinalIgnoreCase);

                if (isProdEnv || !isSwagger)
                {
                    var tokenHandler = new JwtSecurityTokenHandler();
                    foreach (ShopifyAppDetail appDetail in appDetails)
                    {
                        try
                        {
                            var key = Encoding.ASCII.GetBytes(appDetail.ApiSecret);

                            //Setup token validation parameters.
                            var validationParameters = new TokenValidationParameters
                            {
                                ValidateIssuerSigningKey = true,
                                IssuerSigningKey = new SymmetricSecurityKey(key),
                                ValidateIssuer = false, // Optionally set to true if you wish to validate the token issuer.
                                ValidateAudience = false, // Optionally set to true if you wish to validate the token audience.
                                ClockSkew = TimeSpan.Zero // Remove delay when token expires
                            };

                            // Validate the token. This will throw an exception if token is invalid.
                            var principal = tokenHandler.ValidateToken(token, validationParameters, out SecurityToken validatedToken);

                            shopDomain = principal.FindFirst("dest")?.Value;
                            if (!string.IsNullOrEmpty(shopDomain))
                                break;
                        }
                        catch { }
                    }

                    if (string.IsNullOrEmpty(shopDomain))
                    {
                        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                        await context.Response.WriteAsync("Missing shop domain.");
                        return;
                    }

                    try
                    {
                        var uri = new Uri(shopDomain);
                        shopName = uri.Host;
                    }
                    catch (Exception ex)
                    {
                        Log.Error(ex, "Invalid shop domain in token claims.");
                        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                        await context.Response.WriteAsync("Invalid shop domain.");
                        return;
                    }
                }
                else
                {
                    if (string.IsNullOrEmpty(token))
                    {
                        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                        await context.Response.WriteAsync("Unauthorize request.");
                        return;
                    }

                    // In non-production environments, allow passing the shop name directly in the Authorization header for testing purposes.
                    shopName = token; // In non-prod, token is actually the shop name
                }


                using (var scope = _serviceScopeFactory.CreateScope())
                {
                    IShopService _shopService = scope.ServiceProvider.GetRequiredService<IShopService>();

                    string accessToken = string.Empty;
                    if (isProdEnv)
                    {
                        IPrismaService _prismaService = scope.ServiceProvider.GetRequiredService<IPrismaService>();
                        ShopSession? prismaShop = await _prismaService.GetPrismaShopAsync(shopName);

                        if (prismaShop is null)
                        {
                            ShopDTO? existing = await _shopService.GetShopAsync(shopName);
                            //Shop is not available in Prisma DB, check if it is available in SQL DB
                            // If available, Mark IsDeleted true
                            if (existing is not null && existing.IsDeleted is false)
                            {
                                existing.IsDeleted = true;
                                await _shopService.UpdateShopAsync(existing);
                            }
                            context.Response.StatusCode = StatusCodes.Status400BadRequest;
                            await context.Response.WriteAsync("App not found.");
                            return;
                        }
                        accessToken = prismaShop.AccessToken;
                    }

                    ShopDTO? shop = await _shopService.GetShopAsync(shopName);

                    if (shop is not null && shop.IsDeleted is true)
                    {
                        shop.IsDeleted = false;
                        await _shopService.UpdateShopAsync(shop);
                    }

                    if (shop is not null)
                    {
                        // already exists and is active - no lock needed
                        context.Items["shopName"] = shop.ShopName;
                        context.Items["shopId"] = shop.ShopId;
                        await _next(context);
                        return;
                    }

                    SemaphoreSlim sem = _shopLocks.GetOrAdd(shopName, _ => new SemaphoreSlim(1, 1));
                    await sem.WaitAsync();

                    try
                    {
                        shop = await _shopService.GetShopAsync(shopName);
                        //Shop is available in Prisma DB, check if it is available in SQL DB
                        // If not available, Add to SQL DB
                        if (shop is null)
                        {
                            // On First install, Create a new shop in SQL DB with basic plan
                            ShopDTO newShop = new ShopDTO
                            {
                                ShopName = shopName,
                                AccessToken = accessToken,
                                CreatedAt = DateTime.UtcNow,
                                LastUpdated = DateTime.UtcNow,
                                IsDeleted = false
                            };

                            // On first install of app, Activate a 'Basic' plan
                            var _subscriptionService = scope.ServiceProvider.GetRequiredService<ISubscriptionService>();
                            List<PlanMasterDTO> plans = await _subscriptionService.GetPlansAsync();
                            string? planName = appDetails.FirstOrDefault(x => x.ShopName.Equals(shopName, StringComparison.OrdinalIgnoreCase))?.PlanName
                                ?? appDetails
                                .FirstOrDefault(x => x.ShopName.Equals(Constants.DEFAULT_SHOPNAME, StringComparison.OrdinalIgnoreCase))?.PlanName;

                            PlanMasterDTO? basicPlan = plans.FirstOrDefault(p => p.PlanName == planName);
                            ShopSubscription? subscription = null;
                            if (basicPlan is not null)
                            {
                                subscription = new ShopSubscription
                                {
                                    PlanId = basicPlan.Id,
                                    Status = Constants.ACTIVE,
                                    PlanStartDate = DateTime.UtcNow,
                                    IsUpdatedByWebhook = false,
                                    CreatedOn = DateTime.UtcNow,
                                    UpdatedOn = DateTime.UtcNow,
                                };
                            }
                            shop = await _shopService.CreateShopAsync(newShop, subscription);

                            context.Items["shopName"] = shop.ShopName;
                            context.Items["shopId"] = shop.ShopId;

                            if (isProdEnv)
                            {
                                try
                                {
                                    //afte creating shop, update create webhooks
                                    var _webhookService = scope.ServiceProvider.GetRequiredService<IWebhookService>();
                                    await _webhookService.CreateWebhookAsync("APP_SUBSCRIPTIONS_UPDATE", "/api/Webhooks/subscription/update", shop.ShopName, shop.AccessToken);
                                    await _webhookService.CreateWebhookAsync("APP_UNINSTALLED", "/api/Webhooks/app/uninstall", shop.ShopName, shop.AccessToken);
                                }
                                catch (Exception ex)
                                {
                                    Log.Error(ex, $"Error occured during webhooks registration, ShopName: {shop.ShopName}");
                                }
                            }

                            //Seed default Map Designer for shop
                            var _mapDesignerService = scope.ServiceProvider.GetRequiredService<IMapDesignerService>();
                            var mapDesigner = await _mapDesignerService.GetMapDesignerAsync();
                            if (mapDesigner is null)
                            {
                                string jsonFilePath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Helper", "seedMapDesigner.json");
                                if (File.Exists(jsonFilePath))
                                {
                                    string json = File.ReadAllText(jsonFilePath);
                                    MapDesignerDTO seedData = JsonSerializer.Deserialize<MapDesignerDTO>(json, new JsonSerializerOptions
                                    {
                                        PropertyNameCaseInsensitive = true
                                    })!;

                                    await _mapDesignerService.CreateMapDesignerAsync(seedData);
                                }
                            }

                            //seed default App Settings for shop
                            var _appSettingsService = scope.ServiceProvider.GetRequiredService<IAppSettingsService>();
                            var appSettings = await _appSettingsService.GetAppSettingsAsync();
                            if (appSettings is null)
                            {
                                string jsonFilePath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Helper", "seedAppSettings.json");
                                if (File.Exists(jsonFilePath))
                                {
                                    string json = File.ReadAllText(jsonFilePath);
                                    SettingsDTO seedSettings = JsonSerializer.Deserialize<SettingsDTO>(json, new JsonSerializerOptions
                                    {
                                        PropertyNameCaseInsensitive = true
                                    })!;
                                    await _appSettingsService.CreateAppSettingsAsync(seedSettings);
                                }
                            }

                            if (!string.IsNullOrEmpty(shop.Email))
                            {
                                var _klaviyoService = scope.ServiceProvider.GetRequiredService<IKlaviyoService>();
                                await _klaviyoService.UpsertProfileAsync(shop.Email, shop.ShopName);
                            }
                        }
                    }
                    finally
                    {
                        sem.Release();
                        _shopLocks.TryRemove(shopName, out _);
                    }

                    if (string.IsNullOrEmpty(Convert.ToString(context.Items["shopName"])))
                        context.Items["shopName"] = shop.ShopName;  // Store shop name in HttpContext

                    if (Convert.ToInt32(context.Items["shopId"]) == 0)
                        context.Items["shopId"] = shop.ShopId;  // Store ShopId in HttpContext
                }
                await _next(context);
            }
            catch (Exception ex)
            {
                Log.Error(ex, "Error occured during session token validation.");
                throw;
            }
        }
    }

}
