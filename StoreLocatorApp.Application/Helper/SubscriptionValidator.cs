using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Common.Helper;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Helper
{
    /// <summary>
    /// Helper for determining if a shop's subscription is currently active or in a valid trial period.
    /// </summary>
    public static class SubscriptionValidator
    {
        /// <summary>
        /// Returns true if the subscription is ACTIVE, or ON_TRIAL with a TrialEndDate in the future.
        /// </summary>
        public static bool IsValid(ShopSubscriptionDTO? subscription)
        {
            if (subscription is null)
                return false;

            if(subscription.Status == Constants.ACTIVE)
                return true;
            
            if (subscription.Status == Constants.ON_TRIAL && subscription.TrialEndDate.HasValue && subscription.TrialEndDate.Value > DateTime.UtcNow)
                return true;
            
            return false;
        }
    }
}
