using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Domain.Models
{
    public class LocationInsights
    {
        public int NewLocations { get; set; }
        public int UpdatedLocations { get; set; }
        public int Clicks { get; set; }
        public int PageViews { get; set; }
    }
}
