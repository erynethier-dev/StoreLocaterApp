using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.DTOs
{
    public class FaireDTO
    {
        public string? AccessToken { get; set; }
        public DateTime? LastSynced { get; set; }
    }

    public class FaireSyncUpdate
    {
        [Required]
        public required string SyncType { get; set; }
        public int? FrequencyId { get; set; }
    }
}
