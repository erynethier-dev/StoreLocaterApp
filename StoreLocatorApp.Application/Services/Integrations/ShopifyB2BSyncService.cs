using Microsoft.Extensions.Configuration;
using Serilog;
using StoreLocatorApp.Application.Helper;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using StoreLocatorApp.Domain.Interfaces.Integrations;
using System.Collections.Concurrent;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace StoreLocatorApp.Application.Services.Integrations
{
    public class ShopifyB2BSyncService : IShopifyB2BSyncService
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _configuration;
        private readonly IShopifyB2BRepository _shopifyB2BRepository;
        private readonly ILocationRepository _locationRepository;
        private static readonly ConcurrentDictionary<int, SemaphoreSlim> _shopifyB2BSynclocks = new();
        public ShopifyB2BSyncService(
            IHttpClientFactory factory,
            IConfiguration configuration,
            IShopifyB2BRepository shopifyB2BRepository,
            ILocationRepository locationRepository)
        {
            _httpClientFactory = factory;
            _configuration = configuration;
            _shopifyB2BRepository = shopifyB2BRepository;
            _locationRepository = locationRepository;
        }

        public async Task SyncOrdersAsync(int shopId,bool isJobCall, DateTime fromDate, DateTime? toDate)
        {
            SemaphoreSlim shopifyB2BLock = _shopifyB2BSynclocks.GetOrAdd(shopId, _ => new SemaphoreSlim(1, 1));
            await shopifyB2BLock.WaitAsync();
            try
            {
                ShopifyB2B? shopifyB2B = await _shopifyB2BRepository.GetShopifyB2BDetailsAsync(shopId);
                if (shopifyB2B is null) return;

                string? cursor = null;
                bool hasNextPage = false;

                string shopifyDateFilter = string.Empty;
                
                DateTime startDate = isJobCall && shopifyB2B.LastSynced.HasValue
                                        ? shopifyB2B.LastSynced.Value
                                        : fromDate;

                if (toDate is not null)
                    shopifyDateFilter = $"created_at:>={startDate.ToString("yyyy-MM-ddTHH:mm:ssZ")} created_at:<={toDate?.ToString("yyyy-MM-ddTHH:mm:ssZ")}";
                else
                    shopifyDateFilter = $"created_at:>={startDate.ToString("yyyy-MM-ddTHH:mm:ssZ")}";

                string serpBaseUrl = _configuration.GetValue<string>("SerpAPI:BaseUrl")!;
                string serpApiKey = _configuration.GetValue<string>("SerpAPI:ApiKey")!;
                string graphqlEndPoint = _configuration.GetValue<string>("Shopify:GraphqlEndpoint")!;

                using var shopifyClient = _httpClientFactory.CreateClient("ShopifyB2BOrders");
                shopifyClient.DefaultRequestHeaders.Add("X-Shopify-Access-Token", shopifyB2B.AccessToken);

                using var serpClient = _httpClientFactory.CreateClient("Serp");

                do
                {
                    var query = new
                    {
                        query = @"
                            query GetOrders($cursor: String, $searchQuery: String!) {
                              orders(first: 100, after: $cursor, query: $searchQuery) {
                                edges {
                                  cursor
                                  node {
                                    id
                                    name
                                    createdAt
                                    customer{
                                        id
                                        firstName
                                        lastName
                                        companyContactProfiles{
                                            company{
                                                name
                                            }
                                        }
                                    }
                                    shippingAddress {
                                      company
                                      address1
                                      address2
                                      city
                                      province
                                      zip
                                      country
                                    }
                                  }
                                }
                                pageInfo {
                                  hasNextPage
                                }
                              }
                            }",
                        variables = new
                        {
                            cursor,
                            searchQuery = shopifyDateFilter
                        }
                    };

                    string shopifyUrl = $"{shopifyB2B.B2BStoreUrl}{graphqlEndPoint}";
                    StringContent content = new StringContent(JsonSerializer.Serialize(query), Encoding.UTF8, "application/json");
                    HttpResponseMessage shopifyResponse = await shopifyClient.PostAsync(shopifyUrl, content);

                    if (!shopifyResponse.IsSuccessStatusCode)
                    {
                        Log.Error($"Shopify graphQL api call failed for ShopId: {shopId}, B2BStoreUrl: {shopifyB2B.B2BStoreUrl}", shopifyResponse);
                        break;
                    }

                    string jsonData = await shopifyResponse.Content.ReadAsStringAsync();
                    ShopifyOrderGraphQLResponse? result = JsonSerializer.Deserialize<ShopifyOrderGraphQLResponse>(jsonData);

                    if (result?.Data?.Orders?.Edges != null)
                    {
                        foreach (var edge in result.Data.Orders.Edges)
                        {
                            try
                            {
                                await ConsumeSerpApiAndSaveLocationAsync(shopId, edge.Node, serpClient, serpBaseUrl, serpApiKey);
                            }
                            catch (Exception ex)
                            {
                                Log.Error(ex, $"Error occured in ConsumeSerpApiAndSaveLocationAsync method. shopId: {shopId}");
                            }
                        }

                        hasNextPage = result.Data.Orders.PageInfo.HasNextPage;
                        cursor = result.Data.Orders.Edges.LastOrDefault()?.Cursor;
                    }
                    else
                    {
                        hasNextPage = false;
                    }
                } while (hasNextPage);

                //after sync all locations, update the last sync date
                await _shopifyB2BRepository.UpdateSyncDateAsync(shopifyB2B.ShopifyB2BId);
            }
            catch (Exception ex)
            {
                Log.Error(ex, $"Error occured in ShopifyB2b OrderSync Service. shopId: {shopId}, Error: {ex.Message}");
            }
            finally
            {
                shopifyB2BLock.Release();
                _shopifyB2BSynclocks.TryRemove(shopId, out _);
            }
        }

        private async Task ConsumeSerpApiAndSaveLocationAsync(int shopId, ShopifyOrderNode node, HttpClient serpClient, string serpBaseUrl, string serpApiKey)
        {
            string orderId = node.Id!;
            string? company = node.Customer?.CompanyContactProfile?.FirstOrDefault()?.company?.Name;
            string? city = node.ShippingAddress.City;
            string? state = node.ShippingAddress.Province;

            if (string.IsNullOrEmpty(company) || string.IsNullOrEmpty(city) || string.IsNullOrEmpty(state))
            {
                return;
            }

            string searchQuery = $"{company} {city} {state}";

            // 2 orders with same location then first order's location is saved,
            // And for second time we consider that location is available but from another order's location so skip this one
            // condition [existingLocation.ShopifyB2BOrderId != orderId] used to update location in resync
            Location? existingLocation = await _locationRepository.GetLocationBySerpApiQueryAsync(shopId, searchQuery.ToLowerInvariant());
            if (existingLocation is not null && existingLocation.ShopifyB2BOrderId != orderId)
                return;

            string serpUrl = $"{serpBaseUrl}?q={searchQuery}&api_key={serpApiKey}";
            HttpResponseMessage serpResponse = await serpClient.GetAsync(serpUrl);
            if (!serpResponse.IsSuccessStatusCode)
            {
                Log.Error($"serp api call failed in shopifyB2BSync for ShopId: {shopId}, SerpapiUrl: {serpUrl}", serpResponse);
                return;
            }

            string serpJson = await serpResponse.Content.ReadAsStringAsync();
            JsonDocument serpDoc = JsonDocument.Parse(serpJson);
            JsonElement serpRoot = serpDoc.RootElement;

            if (serpRoot.TryGetProperty("knowledge_graph", out JsonElement gkgData))
            {
                string fullAddress = JsonHelper.GetStringProperty(gkgData, "address");
                string title = JsonHelper.GetStringProperty(gkgData, "title");
                bool permanently_closed = JsonHelper.GetBooleanProperty(gkgData, "permanently_closed");

                if (string.IsNullOrEmpty(fullAddress) 
                    || string.IsNullOrEmpty(title) 
                    || permanently_closed
                    || !StringMatcher.Is80PercentMatch(company, title, false))
                {
                    return;
                }

                // Fallback regex to extract US-style addresses
                var addressRegex = new Regex(@"^(?<FullAddress>.+?)                # 1: everything up to the city
                                                \s*,\s*
                                                (?<City>[^,]+)                     # 2: City
                                                \s*,\s*
                                                (?<State>[A-Z]{2})                 # 3: State/Province
                                                \s+
                                                (?<Zip>
                                                    \d{5}(?:-\d{4})?               #    US ZIP or ZIP+4
                                                    |[A-Z]\d[A-Z]\s*\d[A-Z]\d      #    Canadian postal code
                                                )
                                                (?:\s*,\s*(?<Country>.+))?         # 5: optional Country
                                                $", RegexOptions.Compiled | RegexOptions.IgnorePatternWhitespace);
                var match = addressRegex.Match(fullAddress.Trim());
                string addr1 = fullAddress.Trim();
                string addr2 = string.Empty;
                if (match.Success && match.Groups["FullAddress"].Success)
                {
                    string fullAddr = match.Groups["FullAddress"].Value.Trim();
                    var idx = fullAddr.LastIndexOf(',');
                    if (idx >= 0)
                    {
                        addr1 = fullAddr.Substring(0, idx).Trim();
                        addr2 = fullAddr.Substring(idx + 1).Trim();
                    }
                    else
                    {
                        addr1 = fullAddr;
                    }
                }

                var location = new Location
                {
                    ShopId = shopId,
                    ShopifyB2BOrderId = orderId,
                    LocationName = title,

                    Address = new Address
                    {
                        Address1 = addr1,
                        Address2 = addr2,
                        City = match.Success && match.Groups["City"].Success ? match.Groups["City"].Value.Trim() : string.Empty,
                        State = match.Success && match.Groups["State"].Success ? match.Groups["State"].Value.Trim() : string.Empty,
                        Zipcode = match.Success && match.Groups["Zip"].Success ? match.Groups["Zip"].Value.Trim() : string.Empty
                    },
                    PhoneNumber = JsonHelper.GetStringProperty(gkgData, "phone"),
                    Website = JsonHelper.GetStringProperty(gkgData, "website"),
                    Source = Constants.SHOPIFYB2B,
                    Visible = true,
                    FirstUpdated = DateTime.UtcNow,
                    LastUpdated = DateTime.UtcNow,
                    SerpApiQuery = searchQuery.ToLowerInvariant(),
                    Directions = JsonHelper.GetStringProperty(gkgData, "directions")
                };

                location.Socials = JsonHelper.ParseSocials(gkgData);

                location.Hrs = gkgData.TryGetProperty("hours", out var hoursElement) && hoursElement.ValueKind == JsonValueKind.Object
                                                   ? OperationHoursHelper.ParseOperationHours(hoursElement)
                                                   : new List<OperationHour>();

                if (gkgData.TryGetProperty("local_map", out JsonElement mapElement) && mapElement.TryGetProperty("gps_coordinates", out JsonElement gpsElement))
                {
                    location.Latitude = JsonHelper.GetDoubleProperty(gpsElement, "latitude");
                    location.Longitude = JsonHelper.GetDoubleProperty(gpsElement, "longitude");
                }
                else
                {
                    string serpUrl_gmap = $"{serpBaseUrl}?engine=google_maps&q={searchQuery}&api_key={serpApiKey}";
                    HttpResponseMessage serpGmapResponse = await serpClient.GetAsync(serpUrl_gmap);

                    if (serpGmapResponse.IsSuccessStatusCode)
                    {
                        string serpGmapJson = await serpGmapResponse.Content.ReadAsStringAsync();
                        JsonDocument serpGmapDoc = JsonDocument.Parse(serpGmapJson);
                        JsonElement serpGmapRoot = serpGmapDoc.RootElement;
                        if (serpGmapRoot.TryGetProperty("place_results", out JsonElement placeElement) && placeElement.TryGetProperty("gps_coordinates", out JsonElement mapGpsElement))
                        {
                            location.Latitude = JsonHelper.GetDoubleProperty(mapGpsElement, "latitude");
                            location.Longitude = JsonHelper.GetDoubleProperty(mapGpsElement, "longitude");
                        }
                    }
                    else
                    {
                        Log.Error($"serp Gmap api call failed for ShopId: {shopId}, SerpapiUrl_gmap: {serpUrl_gmap}", serpGmapResponse);
                    }
                }
                try
                {
                    await _shopifyB2BRepository.SyncLocationAsync(location);
                }
                catch (Exception ex)
                {
                    Log.Error(ex, $"Exception at ShopifyB2BSyncService while create/sync location for ShopId: {shopId}");
                }
            }
        }
    }
}
