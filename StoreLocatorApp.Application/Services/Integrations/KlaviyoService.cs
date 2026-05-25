using Microsoft.Extensions.Configuration;
using Serilog;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Domain.Entities;
using System;
using System.Buffers.Text;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http.Headers;
using System.Reflection.Metadata;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using static Microsoft.EntityFrameworkCore.DbLoggerCategory;
using static System.Net.WebRequestMethods;

namespace StoreLocatorApp.Application.Services.Integrations
{
    public class KlaviyoService : IKlaviyoService
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _configuration;
        public KlaviyoService(IHttpClientFactory httpClientFactory, IConfiguration configuration)
        {
            _httpClientFactory = httpClientFactory;
            _configuration = configuration;
        }

        public async Task UpsertProfileAsync(string email, string shopName)
        {
            try
            {
                using HttpClient klaviyoClient = _httpClientFactory.CreateClient("Klaviyo");
                {
                    string apiKey = _configuration.GetValue<string>("Klaviyo:ApiKey")!;
                    string revision = _configuration.GetValue<string>("Klaviyo:Revision")!;
                    klaviyoClient.BaseAddress = new Uri(_configuration.GetValue<string>("Klaviyo:BaseUrl")!);
                    klaviyoClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Klaviyo-API-Key", apiKey);
                    klaviyoClient.DefaultRequestHeaders.Add("revision", revision);
                }

                var existingId = await GetProfileIdByEmailAsync(email, klaviyoClient, shopName);

                var props = new Dictionary<string, object>(StringComparer.OrdinalIgnoreCase)
                {
                    ["App Name"] = _configuration.GetValue<string>("Klaviyo:AppName")!,
                    ["Shopify Store URL"] = shopName
                };

                if (existingId is null)
                {
                    // CREATE
                    var payload = new
                    {
                        data = new
                        {
                            type = "profile",
                            attributes = new
                            {
                                email,
                                properties = props,
                            }
                        }
                    };

                    StringContent content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                    HttpResponseMessage klaviyoResponse = await klaviyoClient.PostAsync("/api/profiles", content);
                    string jsonData = await klaviyoResponse.Content.ReadAsStringAsync();
                    if (!klaviyoResponse.IsSuccessStatusCode)
                    {
                        Log.Error($"Klaviyo API Error during Profile create. Shop Name: {shopName}, Shop Email: {email}, Response Data: {jsonData}");
                        return;
                    }
                }
                await SubscribeEmailAsync(klaviyoClient, email, shopName);
            }
            catch (Exception ex)
            {
                Log.Error(ex, $"Klaviyo API Error. Shop Name: {shopName}, Shop Email: {email}, Error: {ex.Message}");
            }
        }

        public async Task SubscribeEmailAsync(HttpClient http, string emailId, string shopName)
        {
            string emailListId = _configuration.GetValue<string>("Klaviyo:EmailListId")!;
            var payload = new
            {
                data = new
                {
                    type = "profile-subscription-bulk-create-job",
                    attributes = new
                    {
                        profiles = new
                        {
                            data = new object[]
                            {
                                new
                                {
                                    type = "profile",
                                    attributes = new
                                    {
                                        email = emailId,
                                        subscriptions = new
                                        {
                                            email = new
                                            {
                                                marketing = new
                                                {
                                                    consent = "SUBSCRIBED",
                                                }
                                            }
                                        },
                                    }
                                }
                            }
                        },
                        historical_import = false
                    },
                    relationships = new
                    {
                        list = new
                        {
                            data = new
                            {
                                type = "list",
                                id = emailListId
                            }
                        }
                    }
                }
            };


            StringContent content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
            var resp = await http.PostAsync("api/profile-subscription-bulk-create-jobs/", content);

            var body = await resp.Content.ReadAsStringAsync();

            if (!resp.IsSuccessStatusCode)
            {
                Log.Error($"Klaviyo API Error during Profile create. Shop Name: {shopName}, Shop Email: {emailId}, Response Data: {body}");
                return;
            }
        }

        private async Task<string?> GetProfileIdByEmailAsync(string email, HttpClient klaviyoClient, string shopName)
        {
            var filter = System.Web.HttpUtility.UrlEncode($"equals(email,\"{email}\")");
            var url = $"api/profiles/?filter={filter}&page[size]=1&fields[profile]=email";

            HttpResponseMessage klaviyoResponse = await klaviyoClient.GetAsync(url);

            string jsonData = await klaviyoResponse.Content.ReadAsStringAsync();
            if (!klaviyoResponse.IsSuccessStatusCode)
            {
                Log.Error($"Klaviyo API Error during Profile fetch. Shop Name: {shopName}, Shop Email: {email}, Response Data: {jsonData}");
                return null;
            }

            var doc = System.Text.Json.JsonDocument.Parse(jsonData);
            if (doc.RootElement.TryGetProperty("data", out var data) && data.ValueKind == System.Text.Json.JsonValueKind.Array)
            {
                if (data.GetArrayLength() > 0)
                {
                    var first = data[0];
                    if (first.TryGetProperty("id", out var idEl))
                        return idEl.GetString();
                }
            }
            return null;
        }
    }
}
