using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Domain.Entities
{
    public class ShopMetric
    {
        public int ShopId { get; set; }
        public DateOnly Date { get; set; }
        public int Clicks { get; set; }
        public int PageViews { get; set; }

        [ForeignKey("ShopId")]
        public ShopMaster? Shop { get; set; }
    }
}
