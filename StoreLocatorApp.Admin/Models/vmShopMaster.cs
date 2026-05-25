namespace StoreLocatorApp.Admin.Models
{
    public class vmShopMaster
    {
        public int ShopId { get; set; }
        public string Shop { get; set; } = null!;
        public string? StoreEmail { get; set; }
      
        public DateTime? FirstInstalledAt { get; set; }
        public string? Plan { get; set; }
        public string? GMapApiKey { get; set; }
        public bool FaireIntegration { get; set; }
        public bool ShopifyB2BIntegration { get; set; }
        public bool RetailersIntegration { get; set; }
    }
}
