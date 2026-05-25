namespace StoreLocatorApp.Application.Models
{
    public class FaireOAuthSettings
    {
        public string AuthorizeBaseUrl { get; set; } = default!;
        public string AccessTokenBaseUrl { get; set; } = default!;
        public string RevokeAccessBaseUrl { get; set; } = default!;
        public string ApplicationId { get; set; } = default!;
        public string ApplicationSecret { get; set; } = default!;
        public string RedirectPath { get; set; } = default!;
        public List<string> Scopes { get; set; } = new();
        public int StateExpirationMinutes { get; set; }
    }
}
