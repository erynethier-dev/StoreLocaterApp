using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Models
{
    public class RetailerSettings
    {
        public int Id { get; set; }
        public List<string> States { get; set; } = new();
        public List<string> Tags { get; set; } = new();
        public string CustomPopupMessage { get; set; } = string.Empty;
    }
}
