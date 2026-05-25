using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.DTOs
{
    public class ShopSubscriptionDTO
    {
        //public int ShopSubscriptionId { get; set; }
        public int PlanId { get; set; }
        public required string Status { get; set; } // Pending, OnTrial, Active, Cancelled, Expired
        public DateTime? PlanStartDate { get; set; }
        public DateTime? TrialEndDate { get; set; }
        public DateTime CreatedOn { get; set; }
        public DateTime UpdatedOn { get; set; }
        public PlanMasterDTO? Plan { get; set; }
    }
}
