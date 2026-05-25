using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class Location
    {
        [Key]
        public int LocationId { get; set; }
        public required int ShopId { get; set; }
        public string? FaireRetailerId { get; set; }
        public string? ShopifyB2BOrderId { get; set; }
        public required string LocationName { get; set; }
        public required Address Address { get; set; }
        public string? PhoneNumber { get; set; }
        public string? Website { get; set; }
        public List<SocialMedia>? Socials { get; set; }
        public List<OperationHour> Hrs { get; set; } = new();
        public string? Logo { get; set; }
        public Marker? Marker { get; set; }
        public List<string>? Tags { get; set; }
        public bool Visible { get; set; }
        public required string Source { get; set; }
        public DateTime FirstUpdated { get; set; } = DateTime.UtcNow;  // First entry timestamp
        public DateTime LastUpdated { get; set; } = DateTime.UtcNow;  // Updated every save
        public string? Latitude { get; set; }  // For map coordinates
        public string? Longitude { get; set; } // For map coordinates
        public string? SerpApiQuery { get; set; } // For ShopifyB2B and Faire
        public string? Directions { get; set; }

        [ForeignKey("ShopId")]
        public ShopMaster? Shop  { get; set; }
    }
}
