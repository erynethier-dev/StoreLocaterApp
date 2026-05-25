using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace StoreLocatorApp.Common.Models
{
    public class AppSubscriptionUpdatePayload
    {
        [JsonPropertyName("app_subscription")]
        public AppSubscriptionData AppSubscription { get; set; } = null!;
    }

    public class AppSubscriptionData
    {
        [JsonPropertyName("admin_graphql_api_id")]
        public string AdminGraphqlApiId { get; set; } = null!;

        [JsonPropertyName("name")]
        public string Name { get; set; } = null!;

        [JsonPropertyName("status")]
        public string Status { get; set; } = null!;

        [JsonPropertyName("admin_graphql_api_shop_id")]
        public string AdminGraphqlApiShopId { get; set; } = null!;

        [JsonPropertyName("created_at")]
        public DateTime CreatedAt { get; set; }

        [JsonPropertyName("updated_at")]
        public DateTime UpdatedAt { get; set; }

        [JsonPropertyName("currency")]
        public string Currency { get; set; } = null!;

        [JsonPropertyName("capped_amount")]
        public decimal? CappedAmount { get; set; }
    }
}
