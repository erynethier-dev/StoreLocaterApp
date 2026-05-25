using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Admin.Models
{
    public class vmRetailer
    {

        public int? RetailerMasterId { get; set; }

        [Required, StringLength(200)]
        public string Name { get; set; } = string.Empty;

        [StringLength(200)]
        public string? Category { get; set; }

        public string? Logo { get; set; }

        [Display(Name = "Logo (png/jpg/jpeg/svg)")]
        public IFormFile? LogoFile { get; set; }

        public bool RemoveLogo { get; set; }
    }
}
