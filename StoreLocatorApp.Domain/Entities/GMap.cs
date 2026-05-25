using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class GMap
    {
        [Key]
        public int GMapId { get; set; }
        public int ShopId { get; set; }
        public required string ApiKey { get; set; }

        [ForeignKey("ShopId")]
        public ShopMaster? Shop { get; set; }
    }
}
