using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Models
{
    public class GraphqlAppSubscriptionCreateResponse
    {
        [JsonPropertyName("data")]
        public CreateData? Data { get; set; }
    }

    public class CreateData
    {
        [JsonPropertyName("appSubscriptionCreate")]
        public AppSubscriptionCreatePayload? AppSubscriptionCreate { get; set; }
    }

    public class AppSubscriptionCreatePayload
    {
        [JsonPropertyName("confirmationUrl")]
        public string? ConfirmationUrl { get; set; }

        [JsonPropertyName("appSubscription")]
        public CreatedAppSubscription? AppSubscription { get; set; }

        [JsonPropertyName("userErrors")]
        public List<UserError>? UserErrors { get; set; }
    }
    public class CreatedAppSubscription
    {
        [JsonPropertyName("id")]
        public string? Id { get; set; }
    }

    public class UserError
    {
        [JsonPropertyName("message")]
        public string? Message { get; set; }

        [JsonPropertyName("field")]
        public List<string>? Field { get; set; }
    }
}
