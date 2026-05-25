using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class Retailer
    {
        public int RetailerMasterId { get; set; }
        public int ShopId { get; set; }
        public string? CustomPopupMessage { get; set; }
        public List<string>? Tags { get; set; }

        [ForeignKey("RetailerMasterId")]
        public RetailerMaster? RetailerMaster { get; set; }
        [ForeignKey("ShopId")]
        public ShopMaster? Shop { get; set; }
    }
}
