using StoreLocatorApp.Domain.Entities;
using System.ComponentModel;
using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Admin.Models
{
    public class vmRetailerLocation
    {
        public int RetailerLocationId { get; set; }
        [DisplayName("Retailer")]
        [Required]
        public int RetailerId { get; set; }
        public List<vmRetailerMaster> Retailers { get; set; } = new();
        [DisplayName("Retailer Name")]
        public string? RetailerName { get; set; } = string.Empty;
        public string? Category { get; set; } = string.Empty;
        [DisplayName("Location Name")]
        [Required]
        public string LocationName { get; set; } = string.Empty;
        [Required]
        public string Address { get; set; } = string.Empty;
        [Required]
        public string City { get; set; } = string.Empty;
        [Required]
        public string State { get; set; } = string.Empty;
        [DisplayName("Zip Code")]
        [Required]
        public string Zipcode { get; set; } = string.Empty;
        [DisplayName("Google Map Direction")]
        public string? GMapDirection { get; set; } = string.Empty;
        [DisplayName("Hours Of Operation")]
        public List<vmOperationHour> Hrs { get; set; } = new();
        [DisplayName("Store URL")]
        public string? StoreUrl { get; set; } = string.Empty;
        [DisplayName("Phone Number")]
        public string? PhoneNumber { get; set; } = string.Empty;
        [DisplayName("Last Updated")]
        public DateTime LastUpdated { get; set; } = DateTime.UtcNow;
        public string? Latitude { get; set; } = string.Empty;
        public string? Longitude { get; set; } = string.Empty;

    }

    public class vmOperationHour
    {
        public int HourId { get; set; }
        public string? DayOfWeek { get; set; } = string.Empty; // "Sunday", "Monday", etc.
        public string? From { get; set; } = string.Empty; // "09:00"
        public string? To { get; set; } = string.Empty;   // "17:00"
        public bool Visible { get; set; }
    }

    public class vmRetailerMaster
    {
        public int RetailerMasterId { get; set; }
        public string Name { get; set; } = string.Empty;
    }
}
