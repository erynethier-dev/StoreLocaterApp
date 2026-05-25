using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.DTOs
{
    public  class ShopDTO
    {
        public int ShopId { get; set; }
        public required string ShopName { get; set; }
        public required string AccessToken { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime LastUpdated { get; set; } = DateTime.UtcNow;
        public bool IsDeleted { get; set; }
        public string? ShopifyShopId { get; set; }
        public string? Email { get; set; }
    }
}
