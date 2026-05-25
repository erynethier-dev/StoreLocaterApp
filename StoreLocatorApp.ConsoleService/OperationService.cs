using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Serilog;
using StoreLocatorApp.Application.Helper;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Infrastructure.Data;
using System.Text.Json;

namespace StoreLocatorApp.ConsoleService
{
    public class OperationService
    {
        private readonly SLContext _context;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _configuration;
        public OperationService(SLContext context, IHttpClientFactory httpClientFactory, IConfiguration configuration)
        {
            _context = context;
            _httpClientFactory = httpClientFactory;
            _configuration = configuration;
        }

        public async Task AddLocationDirections()
        {
            try
            {


                List<Location> locations = await _context.Locations
                    .Include(x => x.Address)
                    .Where(x => (x.Source == Constants.FAIRE || x.Source == Constants.SHOPIFYB2B)
                            && !string.IsNullOrEmpty(x.LocationName)
                            && x.Address != null
                            && !string.IsNullOrEmpty(x.Address.City)
                            && !string.IsNullOrEmpty(x.Address.State))
                    .Select(x => new Location
                    {
                        LocationId = x.LocationId,
                        ShopId = x.ShopId,
                        LocationName = x.LocationName,
                        Address = x.Address,
                        Source = x.Source,
                        SerpApiQuery = x.SerpApiQuery,
                    }).ToListAsync();

                Console.WriteLine($"Total {locations.Count} locations fetched.");

                if (locations.Count == 0) return;

                using var serpClient = _httpClientFactory.CreateClient("Serp");
                string serpBaseUrl = _configuration.GetValue<string>("SerpAPI:BaseUrl")!;
                string serpApiKey = _configuration.GetValue<string>("SerpAPI:ApiKey")!;

                const int maxDegreeOfParallelism = 5;
                var throttler = new SemaphoreSlim(maxDegreeOfParallelism);
                var nowUtc = DateTime.UtcNow;

                var results = new List<(int LocationId, string? Directions)>(locations.Count);

                var tasks = locations.Select(async c =>
                {
                    await throttler.WaitAsync();
                    try
                    {
                        var query = string.IsNullOrWhiteSpace(c.SerpApiQuery)
                            ? $"{c.LocationName} {c.Address.City} {c.Address.State}"
                            : c.SerpApiQuery;

                        // Properly build query string (handles encoding).
                        string serpUrl = $"{serpBaseUrl}?q={query}&api_key={serpApiKey}";

                        using var req = new HttpRequestMessage(HttpMethod.Get, serpUrl);
                        HttpResponseMessage resp = await serpClient.GetAsync(serpUrl);
                        var json = await resp.Content.ReadAsStringAsync();

                        if (!resp.IsSuccessStatusCode)
                        {
                            Log.Warning("SerpAPI call failed: {StatusCode} LocId={LocationId} Name={Name} Body={Body}",
                                (int)resp.StatusCode, c.LocationId, c.LocationName, json);
                            return;
                        }

                        // Parse minimal JSON we need
                        using JsonDocument doc = JsonDocument.Parse(json);
                        JsonElement root = doc.RootElement;

                        if (!root.TryGetProperty("knowledge_graph", out JsonElement kg))
                            return;

                        string title = JsonHelper.GetStringProperty(kg, "title");
                        string fullAddress = JsonHelper.GetStringProperty(kg, "address");
                        bool permanentlyClosed = JsonHelper.GetBooleanProperty(kg, "permanently_closed");

                        if (string.IsNullOrWhiteSpace(title)
                            || string.IsNullOrWhiteSpace(fullAddress)
                            || permanentlyClosed
                            || !StringMatcher.Is80PercentMatch(c.LocationName, title!, false))
                        {
                            // Skip if confidence is low or closed
                            Console.WriteLine($"Location skip form string match condition. LocationId: {c.LocationId}, LocationName: {c.LocationName}");
                            return;
                        }

                        string directions = JsonHelper.GetStringProperty(kg, "directions");
                        if (!string.IsNullOrEmpty(directions))
                        {
                            lock (results) results.Add((c.LocationId, directions));
                        }
                    }
                    catch (Exception ex)
                    {
                        Log.Error(ex, "Error processing LocationId={LocationId}", c.LocationId);
                    }
                    finally
                    {
                        throttler.Release();
                    }
                });

                await Task.WhenAll(tasks);

                if (results.Count == 0) return;

                Console.WriteLine($"SerpAPI Call Completed...");

                const int batchSize = 200;
                for (int i = 0; i < results.Count; i += batchSize)
                {
                    var slice = results.Skip(i).Take(batchSize).ToList();
                    var locationIds = slice.Select(x => x.LocationId).ToList();

                    var directionsMap = slice.ToDictionary(x => x.LocationId, x => x.Directions);

                    foreach (var locId in locationIds)
                    {
                        var directions = directionsMap[locId];

                        await _context.Locations
                            .Where(l => l.LocationId == locId)
                            .ExecuteUpdateAsync(
                                s => s
                                    .SetProperty(l => l.Directions, directions)
                                    .SetProperty(l => l.LastUpdated, nowUtc)
                                );
                    }
                }

            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error Occured: {ex.Message}");
            }
        }
    }
}
