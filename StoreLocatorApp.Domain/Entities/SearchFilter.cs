using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class SearchFilter
    {
        [Key]
        public int SearchFilterId { get; set; }
        public int ShopId { get; set; }
        public required string Tag { get; set; }

        [ForeignKey("ShopId")]
        public ShopMaster? Shop { get; set; }
    }
}
