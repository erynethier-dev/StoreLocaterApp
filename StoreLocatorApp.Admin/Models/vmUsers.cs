namespace StoreLocatorApp.Admin.Models
{
    public class vmUsers
    {
        public string userID { get; set; } = null!;
        public string Username { get; set; } = null!;
        public string Email { get; set; } = null!;
        public bool IsActive { get; set; }
    }
}
