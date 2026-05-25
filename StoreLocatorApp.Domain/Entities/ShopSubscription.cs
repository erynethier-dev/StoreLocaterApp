using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class ShopSubscription
    {
        [Key]
        public int ShopSubscriptionId { get; set; }
        public int ShopId { get; set; }
        public int PlanId { get; set; }
        public string? ShopifyChargeId { get; set; } // ShopifyChargeId not available for free plan
        public required string Status { get; set; } // Pending, OnTrial, Active, Cancelled, Expired
        public DateTime? PlanStartDate { get; set; }
        public DateTime? TrialEndDate { get; set; }
        public DateTime CreatedOn { get; set; }
        public DateTime UpdatedOn { get; set; }
        public bool IsUpdatedByWebhook { get; set; }

        [ForeignKey("PlanId")]
        public PlanMaster? Plan { get; set; }
        [ForeignKey("ShopId")]
        public ShopMaster? Shop { get; set; }
    }
}
