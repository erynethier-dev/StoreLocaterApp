using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Domain.Entities
{
    public class RetailerMaster
    {
        [Key]
        public int RetailerMasterId { get; set; }
        public required string Name { get; set; }
        public string? Logo { get; set; }
        public string? Category { get; set; }

        public List<RetailerLocation> RetailerLocations { get; set; } = new();
        public List<ShopMaster> Shops { get; set; } = new();
    }
}
