using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.DTOs
{
    public class PlanMasterDTO
    {
        public int Id { get; set; }
        [Required]
        public required string PlanName { get; set; } // e.g., Basic, Advanced, Business Plus, etc.
        public int TrialDays { get; set; }
        public int MaxLocations { get; set; }
        public bool IsFree { get; set; }
        // Feature Toggles
        public bool SearchFilters { get; set; }
        public bool GMap { get; set; }
        public bool BulkImport { get; set; }
        public bool FaireIntegration { get; set; }
        public bool RetailerLocations { get; set; }
        public bool ShopifyB2BIntegrations { get; set; }
        public bool PrioritySupport { get; set; }
    }
}
