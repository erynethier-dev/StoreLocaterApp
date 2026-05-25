using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.DTOs
{
    public class ShopifyB2BDTO
    {
        public bool IsSameB2BStore { get; set; }
        [Required]
        public required string B2BStoreUrl { get; set; }
        [Required]
        public required string AccessToken { get; set; }
        public DateTime? LastSynced { get; set; }
        public string? SyncType { get; set; }
        public int? FrequencyId { get; set; }
    }
}
