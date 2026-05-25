using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Admin.Models
{
    public class vmLogin
    {
        [Required]
        public required string Username { get; set; }

        [Required]
        [DataType(DataType.Password)]
        public required string Password { get; set; }
    }
}
