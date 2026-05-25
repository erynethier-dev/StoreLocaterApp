using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Common.Helper
{
    public static class HangfireJobHelper
    {
        public static string GetShopifyB2BJobRecurringId(string shopName)
        {
            string shopHandle = shopName.Split(new[] { ".myshopify.com" }, StringSplitOptions.None)[0];
            return $"{Constants.SHOPIFYB2B}-{shopHandle}";
        }
        public static string GetFaireJobRecurringId(string shopName)
        {
            string shopHandle = shopName.Split(new[] { ".myshopify.com" }, StringSplitOptions.None)[0];
            return $"{Constants.FAIRE}-{shopHandle}";
        }
    }
}
