using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Common.Helper
{
    public static class Constants
    {
        // Location Source
        public static string MANUAL = "Manual";
        public static string RETAILER = "Retailer";
        public static string FAIRE = "Faire";
        public static string SHOPIFYB2B = "ShopifyB2B";


        // Subscription Status
        public static string PENDING = "PENDING";
        public static string ON_TRIAL = "ONTRIAL";
        public static string ACTIVE = "ACTIVE";
        public static string CANCELLED = "CANCELLED";
        public static string EXPIRED = "EXPIRED";
        public static string DECLINED = "DECLINED";
        public static string FROZEN = "FROZEN";

        public static string DEFAULT_SHOPNAME = "default";

        //Sync Type
        public static string SYNC_AUTOMATICALLY = "Automatically";
        public static string SYNC_MANUALLY = "Manually";
    }
}
