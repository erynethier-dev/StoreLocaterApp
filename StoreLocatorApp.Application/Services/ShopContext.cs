using Microsoft.AspNetCore.Http;
using StoreLocatorApp.Application.Interfaces;

namespace StoreLocatorApp.Application.Services
{
    public class ShopContext : IShopContext
    {
        private readonly IHttpContextAccessor _httpContextAccessor;

        public ShopContext(IHttpContextAccessor httpContextAccessor)
        {
            _httpContextAccessor = httpContextAccessor;
        }

        public int GetShopId()
        {
            var shopId = _httpContextAccessor.HttpContext?.Items["shopId"];
            if (shopId is null) throw new Exception("ShopId not found.");
            return (int)shopId;
        }

        public string GetShopName()
        {
            var shopName = _httpContextAccessor.HttpContext?.Items["shopName"];
            if (shopName is null) throw new Exception("ShopName not found.");
            return (string)shopName;
        }
    }
}
