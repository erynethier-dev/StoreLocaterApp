using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.DTOs
{
    public class SettingsDTO
    {
        [Required]
        public required string Language { get; set; }
    }
}
