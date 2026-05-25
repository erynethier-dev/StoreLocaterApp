using StoreLocatorApp.Common.Models;

namespace StoreLocatorApp.Application.DTOs
{
    public class RetailerLocationDTO
    {
        public int RetailerMasterId { get; set; }

        public required string Address1 { get; set; }
        public string? Address2 { get; set; }
        public required string City { get; set; }
        public required string State { get; set; }
        public required string Zipcode { get; set; }

        public string? PhoneNumber { get; set; }
        public string? MapURL { get; set; }
        public string? StoreLink { get; set; }

        public List<OperationHourDTO> Hrs { get; set; } = new();

        public DateTime Added { get; set; } = DateTime.UtcNow;  // First entry timestamp
        public DateTime Updated { get; set; } = DateTime.UtcNow;
    }
}
