using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.Models
{
    public class RetailerMasterRequest
    {
        public int Id { get; set; }
        [Required]
        public required string Name { get; set; }
        public IFormFile? Logo { get; set; }
        public string? Category { get; set; }
    }
}
