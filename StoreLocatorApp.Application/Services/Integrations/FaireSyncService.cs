using Microsoft.Extensions.Configuration;
using Serilog;
using StoreLocatorApp.Application.Helper;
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
    public class FaireSyncService : IFaireSyncService
    {
        private readonly IFaireRepository _faireRepository;
        private readonly IConfiguration _configuration;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly ILocationRepository _locationRepository;
        private static readonly ConcurrentDictionary<int, SemaphoreSlim> _faireSynclocks = new();
        public FaireSyncService(IFaireRepository repository, IConfiguration configuration, ILocationRepository locationRepository, IHttpClientFactory factory)
        {
            _faireRepository = repository;
            _configuration = configuration;
            _httpClientFactory = factory;
            _locationRepository = locationRepository;
        }

        public async Task SyncOrdersAsync(int shopId, bool isJobCall, DateTime startDate, DateTime? endDate = null)
        {
            SemaphoreSlim faireLock = _faireSynclocks.GetOrAdd(shopId, _ => new SemaphoreSlim(1, 1));
            await faireLock.WaitAsync();
            try
            {
                Faire? faireDetails = await _faireRepository.GetFaireDetailsAsync(shopId);
                if (faireDetails?.AccessToken is null) return;

                string applicationId = _configuration.GetValue<string>("Faire:ApplicationId")!;
                string applicationSecret = _configuration.GetValue<string>("Faire:ApplicationSecret")!;
                var credentials = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{applicationId}:{applicationSecret}"));

                string orderUrl = _configuration.GetValue<string>("Faire:AllOrderBaseUrl")!;
                string serpBaseUrl = _configuration.GetValue<string>("SerpAPI:BaseUrl")!;
                string serpApiKey = _configuration.GetValue<string>("SerpAPI:ApiKey")!;

                using var faireClient = _httpClientFactory.CreateClient("Faire");
                faireClient.DefaultRequestHeaders.Add("X-FAIRE-OAUTH-ACCESS-TOKEN", faireDetails.AccessToken);
                faireClient.DefaultRequestHeaders.Add("X-FAIRE-APP-CREDENTIALS", credentials);

                using var serpClient = _httpClientFactory.CreateClient("Serp");
                string isoStartDate = isJobCall && faireDetails.LastSynced.HasValue
                                        ? faireDetails.LastSynced.Value.ToString("o")
                                        : startDate.ToString("o");
                string? cursor = null;
                bool shouldStop = false;
                try
                {
                    do
                    {
                        var faireRequestUrl = string.IsNullOrEmpty(cursor)
                                            ? $"{orderUrl}?created_at_min={isoStartDate}"
                                            : $"{orderUrl}?cursor={cursor}";

                        HttpResponseMessage faireResponse = await faireClient.GetAsync(faireRequestUrl);
                        if (!faireResponse.IsSuccessStatusCode)
                        {
                            Log.Error($"Faire api call failed for ShopId: {shopId}", faireResponse);
                            break;
                        }

                        string faireJson = await faireResponse.Content.ReadAsStringAsync();
                        FaireOrderAPIResponse? faireResponseDto = JsonSerializer.Deserialize<FaireOrderAPIResponse>(faireJson);

                        if (faireResponseDto != null)
                        {
                            foreach (var order in faireResponseDto.Orders)
                            {
                                try
                                {
                                    if (endDate.HasValue && order.UpdatedAt > endDate.Value)
                                    {
                                        Log.Information($"Stopping sync: Order {order.Id} updated at {order.UpdatedAt} exceeds end date {endDate.Value}");
                                        shouldStop = true; // prevent further paging
                                        break;
                                    }

                                    string companyName = order.Address.CompanyName;
                                    string address_city = order.Address.City;
                                    string address_state = order.Address.State;
                                    string orderRetailerId = order.RetailerId;

                                    string searchQuery = $"{companyName} {address_city} {address_state}";

                                    // 2 orders with same location then first order's location is saved,
                                    // And for second time we consider that location is available but from another order's location so skip this one
                                    Location? existingLocation = await _locationRepository.GetLocationBySerpApiQueryAsync(shopId, searchQuery.ToLowerInvariant());
                                    if (existingLocation is not null && existingLocation.FaireRetailerId != orderRetailerId)
                                        return;

                                    string serpUrl = $"{serpBaseUrl}?q={searchQuery}&api_key={serpApiKey}";
                                    HttpResponseMessage serpResponse = await serpClient.GetAsync(serpUrl);
                                    if (!serpResponse.IsSuccessStatusCode)
                                    {
                                        Log.Error($"serp api call failed for ShopId: {shopId}, SerpapiUrl: {serpUrl}", serpResponse);
                                        continue;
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
                                            || !StringMatcher.Is80PercentMatch(companyName, title, false))
                                        {
                                            continue;
                                        }

                                        // Fallback regex to extract US-style addresses
                                        var addressRegex = new Regex(@"^(?<FullAddress>.+?)              # 1: everything up to the city
                                                                      \s*,\s*
                                                                      (?<City>[^,]+)                     # 2: City
                                                                      \s*,\s*
                                                                      (?<State>[A-Z]{2})                 # 3: State/Province
                                                                      \s+
                                                                      (?<Zip>
                                                                          \d{5}(?:-\d{4})?               #    US ZIP or ZIP+4
                                                                         |[A-Z]\d[A-Z]\s*\d[A-Z]\d       #    Canadian postal code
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
                                            FaireRetailerId = orderRetailerId,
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
                                            Source = Constants.FAIRE,
                                            Visible = true,
                                            FirstUpdated = DateTime.UtcNow,
                                            LastUpdated = DateTime.UtcNow,
                                            SerpApiQuery = searchQuery,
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
                                            await _faireRepository.SyncLocationAsync(location);
                                        }
                                        catch (Exception ex)
                                        {
                                            Log.Error(ex, $"Exception at FaireSyncService while create/sync location for ShopId: {shopId}");
                                        }
                                    }
                                }
                                catch (Exception ex)
                                {
                                    Log.Error(ex, $"Exception at FaireSyncService for ShopId: {shopId}");
                                }
                            }

                            if (shouldStop)
                                break;

                            cursor = faireResponseDto.Cursor;
                        }
                    } while (!string.IsNullOrEmpty(cursor));

                    //after sync all locations, update the last sync date
                    await _faireRepository.UpdateSyncDateAsync(faireDetails.FaireId);
                }
                catch (Exception ex)
                {
                    Log.Error(ex, $"Exception at FaireSyncService while fetch faire location from api for ShopId: {shopId}");
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, $"Exception at FaireSyncService, ShopId: {shopId}, Error: {ex.Message}");
            }
            finally
            {
                faireLock.Release();
                _faireSynclocks.TryRemove(shopId, out _);
            }
        }
    }
}
