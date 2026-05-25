using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Numerics;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Domain.Entities
{
    public class PlanMaster
    {
        [Key]
        public int PlanMasterId { get; set; }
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

        public List<ShopSubscription> ShopSubscriptions { get; set; } = new List<ShopSubscription>();
    }
}
