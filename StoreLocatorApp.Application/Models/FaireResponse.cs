namespace StoreLocatorApp.Application.Models
{
    public class FaireResponse
    {
        public bool IsIntegrated { get; set; }
        public string? AuthorizationURL { get; set; }
        public DateTime? LastSynced { get; set; }
        public string? SyncType { get; set; }
        public int? FrequencyId { get; set; }
    }
}
