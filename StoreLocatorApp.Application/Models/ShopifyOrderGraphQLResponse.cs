using System.Text.Json.Serialization;

namespace StoreLocatorApp.Application.Models
{
    public class ShopifyOrderGraphQLResponse
    {
        [JsonPropertyName("data")]
        public ShopifyOrderData Data { get; set; } = new ShopifyOrderData();
    }

    public class ShopifyOrderData
    {
        [JsonPropertyName("orders")]
        public ShopifyOrderConnection Orders { get; set; } = new ShopifyOrderConnection();
    }

    public class ShopifyOrderConnection
    {
        [JsonPropertyName("edges")]
        public List<ShopifyOrderEdge> Edges { get; set; } = new List<ShopifyOrderEdge>();
        [JsonPropertyName("pageInfo")]
        public PageInfo PageInfo { get; set; } = new PageInfo();
    }

    public class ShopifyOrderEdge
    {
        [JsonPropertyName("cursor")]
        public string? Cursor { get; set; }
        [JsonPropertyName("node")]
        public ShopifyOrderNode Node { get; set; } = new ShopifyOrderNode();
    }

    public class PageInfo
    {
        [JsonPropertyName("hasNextPage")]
        public bool HasNextPage { get; set; }
    }

    public class ShopifyOrderNode
    {
        [JsonPropertyName("id")]
        public string? Id { get; set; }
        [JsonPropertyName("name")]
        public string? Name { get; set; }
        [JsonPropertyName("createdAt")]
        public DateTime CreatedAt { get; set; }
        [JsonPropertyName("customer")]
        public CustomerDetails Customer { get; set; } = new CustomerDetails();
        [JsonPropertyName("shippingAddress")]
        public AddressDto ShippingAddress { get; set; } = new AddressDto();
    }

    public class CustomerDetails
    {
        [JsonPropertyName("id")]
        public string? Id { get; set; }
        [JsonPropertyName("firstName")]
        public string? FirstName { get; set; }
        [JsonPropertyName("lastName")]
        public string? LastName { get; set; }
        [JsonPropertyName("companyContactProfiles")]
        public List<CompanyProfile> CompanyContactProfile { get; set; } = new List<CompanyProfile>();
    }

    public class CompanyProfile
    {
        [JsonPropertyName("company")]
        public CompanyDetails company { get; set; } = new CompanyDetails();
    }

    public class CompanyDetails
    {
        [JsonPropertyName("name")]
        public string? Name { get; set; }
    }
    public class AddressDto
    {
        [JsonPropertyName("company")]
        public string? Company { get; set; }
        [JsonPropertyName("address1")]
        public string? Address1 { get; set; }
        [JsonPropertyName("address2")]
        public string? Address2 { get; set; }
        [JsonPropertyName("city")]
        public string? City { get; set; }
        [JsonPropertyName("province")]
        public string? Province { get; set; } //state
        [JsonPropertyName("zip")]
        public string? Zip { get; set; }
        [JsonPropertyName("country")]
        public string? Country { get; set; }
    }

}
