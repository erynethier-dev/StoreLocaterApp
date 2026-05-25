using Microsoft.Extensions.Configuration;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Services
{
    public class WebhookService : IWebhookService
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _configuration;
        public WebhookService(IHttpClientFactory httpClientFactory, IConfiguration configuration)
        {
            _httpClientFactory = httpClientFactory;
            _configuration = configuration;
        }

        public async Task CreateWebhookAsync(string topic, string callbackUrl, string shopName, string accessToken)
        {
            string apiDomain = _configuration.GetValue<string>("APIDomain")!;
            string graphqlEndPoint = _configuration.GetValue<string>("Shopify:GraphqlEndpoint")!;
            string shopifyEndpoint = $"https://{shopName}{graphqlEndPoint}";

            callbackUrl = $"{apiDomain}{callbackUrl}";

            using var shopifyClient = _httpClientFactory.CreateClient("ShopifyWebhook");
            shopifyClient.DefaultRequestHeaders.Add("X-Shopify-Access-Token", accessToken);

            var request = new
            {
                query = @"
                    mutation CreateWebhook(
                      $topic: WebhookSubscriptionTopic!
                      $webhookSubscription: WebhookSubscriptionInput!
                    ) {
                      webhookSubscriptionCreate(
                        topic: $topic
                        webhookSubscription: $webhookSubscription
                      ) {
                        webhookSubscription {
                          id
                          topic
                          format
                          endpoint {
                            __typename
                            ... on WebhookHttpEndpoint {
                              callbackUrl
                            }
                          }
                        }
                        userErrors {
                          field
                          message
                        }
                      }
                    }",
                variables = new
                {
                    topic,
                    webhookSubscription = new
                    {
                        callbackUrl,
                        format = "JSON"
                    }
                }
            };

            StringContent content = new StringContent(JsonSerializer.Serialize(request), Encoding.UTF8, "application/json");
            HttpResponseMessage response = await shopifyClient.PostAsync(shopifyEndpoint, content);

            response.EnsureSuccessStatusCode();
        }
    }
}
