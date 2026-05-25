using StoreLocatorApp.Common.Helper;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class ShopifyB2B
    {
        [Key]
        public int ShopifyB2BId { get; set; }
        public int ShopId { get; set; }
        public bool IsSameB2BStore { get; set; }
        public required string B2BStoreUrl { get; set; }
        public required string AccessToken { get; set; }
        public DateTime? LastSynced { get; set; }
        public required string SyncType { get; set; } = Constants.SYNC_MANUALLY;
        public int? SyncFrequencyMasterId { get; set; }

        [ForeignKey("ShopId")]
        public ShopMaster? Shop { get; set; }

        [ForeignKey("SyncFrequencyMasterId")]
        public SyncFrequencyMaster? SyncFrequencyMaster { get; set; }
    }
}
