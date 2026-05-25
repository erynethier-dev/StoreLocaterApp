using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.DTOs
{
    public class SearchFilterDTO
    {
        public int Id { get; set; }
        [Required]
        public required string Tag { get; set; }
    }
}
