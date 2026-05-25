using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.DTOs
{
    public class GMapDTO
    {
        [Required]
        public required string ApiKey { get; set; }
    }
}
