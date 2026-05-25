using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Domain.Entities
{
    public class ShopSession
    {
        public string Shop { get; set; } = null!;
        public string AccessToken { get; set; } = null!;
    }
}
