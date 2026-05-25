using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.Models
{
   public class ResyncRequest
    {
        [Required]
        public required DateTime StartDate { get; set; }
        [Required]
        public required DateTime EndDate { get; set; }
    }
}
