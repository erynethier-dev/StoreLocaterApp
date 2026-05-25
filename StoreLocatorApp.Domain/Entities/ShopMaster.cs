using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Domain.Entities
{
    public class ShopMaster
    {
        [Key]
        public int ShopId { get; set; }
        public required string ShopName { get; set; }
        public required string AccessToken { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime LastUpdated { get; set; } = DateTime.UtcNow;
        public bool IsDeleted { get; set; }
        public string? FaireAuthState { get; set; }
        public DateTime? FaireAuthStateExpiresAt { get; set; }
        public string? ShopifyShopId { get; set; }
        public string? Email { get; set; }

        public List<Location> Locations { get; set; } = new();
        public MapDesigner? MapDesigner { get; set; }
        public Settings? Settings { get; set; }
        public GMap? GMap { get; set; }
        public Faire? Faire { get; set; }
        public ShopifyB2B? ShopifyB2B { get; set; }
        public List<RetailerMaster>? RetailerMasters { get; set; }
        public List<SearchFilter>? SearchFilters { get; set; }
        public List<ShopMetric>? ShopMetrics { get; set; }
        public List<ShopSubscription>? ShopSubscriptions { get; set; }
    }
}
