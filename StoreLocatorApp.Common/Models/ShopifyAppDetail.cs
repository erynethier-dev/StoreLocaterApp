using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Common.Models
{
    public class ShopifyAppDetail
    {
        public string ShopName { get; set; } = null!;
        public string ApiSecret { get; set; } = null!;
        public string AppHandle { get; set; } = null!;
        public string PrismaDBPath { get; set; } = null!;
        public string PlanName { get; set; } = null!;
    }
}
