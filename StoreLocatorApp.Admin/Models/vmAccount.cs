using StoreLocatorApp.Admin.Helper;
using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Admin.Models
{
    public class vmAccount
    {
        [Required]
        public string Username { get; set; } = null!;
        [Required]
        [EmailAddress]
        public string Email { get; set; } = null!;

        [Display(Name = "User Role")]
        public UserRole Role { get; set; }

        public vmChangePassword vmChangePassword { get; set; } = null!;
    }

    public class vmChangePassword
    {
        [Required]
        [DataType(DataType.Password)]
        public required string OldPassword { get; set; }

        [Required]
        [StringLength(100, ErrorMessage = "The {0} must be at least {2} and at max {1} characters long.", MinimumLength = 6)]
        [DataType(DataType.Password)]
        [Display(Name = "New Password")]
        public required string NewPassword { get; set; }

        [Required(ErrorMessage = "The Confirm New Password field is required")]
        [DataType(DataType.Password)]
        [Display(Name = "Confirm new password")]
        [Compare("NewPassword", ErrorMessage = "The new password and confirmation password do not match.")]
        public required string ConfirmNewPassword { get; set; }
    }
}
