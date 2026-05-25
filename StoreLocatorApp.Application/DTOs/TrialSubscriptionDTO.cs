using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.DTOs
{
    public class TrialSubscriptionDTO
    {
        public int SubscriptionId { get; set; }
        public int ShopId { get; set; }
        public int PlanId { get; set; }
        public DateTime? TrialEndDate { get; set; }
        public string? AccessToken { get; set; }
    }

    public class RevokeTrialSubscriptionDTO
    {
        public int ShopId { get; set; }
    }
}
