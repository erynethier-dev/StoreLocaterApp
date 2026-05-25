using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class RetailerLocation
    {
        [Key]
        public int RetailerLocationId { get; set; }
        public int RetailerMasterId { get; set; }

        public required string LocationName { get; set; }
        public required string Address1 { get; set; }
        public required string City { get; set; }
        public required string State { get; set; }
        public required string Zipcode { get; set; }

        public string? PhoneNumber { get; set; }
        public string? GMapDirection { get; set; }
        public string? StoreUrl { get; set; }
        public DateTime FirstUpdated { get; set; } = DateTime.UtcNow;  // First entry timestamp
        public DateTime LastUpdated { get; set; } = DateTime.UtcNow;  // Updated every save
        public string? Latitude { get; set; }  // For map coordinates
        public string? Longitude { get; set; } // For map coordinates

        public List<OperationHour> Hrs { get; set; } = new();

        [ForeignKey("RetailerMasterId")]
        public RetailerMaster? RetailerMaster { get; set; }
    }
}
