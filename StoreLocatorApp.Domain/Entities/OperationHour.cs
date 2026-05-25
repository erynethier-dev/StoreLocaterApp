using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class OperationHour
    {
        [Key]
        public int HourId { get; set; }
        public int? LocationId { get; set; }
        public int? RetailerLocationId { get; set; }

        public required string DayOfWeek { get; set; }  // "Sunday", "Monday", etc.
        public string? From { get; set; } // "09:00"
        public string? To { get; set; }   // "17:00"
        public bool Visible { get; set; }

        [ForeignKey("LocationId")]
        public Location? Location { get; set; }

        [ForeignKey("RetailerLocationId")]
        public RetailerLocation? RetailerLocation { get; set; }
    }
}
