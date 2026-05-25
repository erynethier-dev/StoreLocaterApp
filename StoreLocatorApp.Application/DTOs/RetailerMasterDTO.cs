using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.DTOs
{
    public class RetailerMasterDTO
    {
        public int Id { get; set; }
        [Required]
        public required string Name { get; set; }
        public string? logo { get; set; }
        public string? Category { get; set; }
    }
}
