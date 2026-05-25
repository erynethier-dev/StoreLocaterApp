using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class Address
    {
        [Key]
        public int AddressId { get; set; }
        public int LocationId { get; set; }

        public required string Address1 { get; set; }
        public string? Address2 { get; set; }
        public required string City { get; set; }
        public required string State { get; set; }
        public required string Zipcode { get; set; }

        [ForeignKey("LocationId")]
        public Location? Location { get; set; }
    }
}
