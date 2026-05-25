using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Models
{
    public class GraphqlActiveSubscriptionsResponse
    {
        [JsonPropertyName("data")]
        public NodeData? Data { get; set; }

    }

    public class NodeData
    {
        [JsonPropertyName("node")]
        public AppSubscription? Node { get; set; }
    }

    public class AppSubscription
    {
        [JsonPropertyName("id")]
        public string? Id { get; set; }

        [JsonPropertyName("name")]
        public string? Name { get; set; }

        [JsonPropertyName("status")]
        public string? Status { get; set; }

        [JsonPropertyName("test")]
        public bool Test { get; set; }

        [JsonPropertyName("trialDays")]
        public int TrialDays { get; set; }

        [JsonPropertyName("returnUrl")]
        public string? ReturnUrl { get; set; }

        [JsonPropertyName("createdAt")]
        public DateTime CreatedAt { get; set; }
    }
}
