using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class Settings
    {
        [Key]
        public int SettingsId { get; set; }
        public int ShopId { get; set; }
        public required string Language { get; set; }

        [ForeignKey("ShopId")]
        public ShopMaster? Shop { get; set; }
    }
}
