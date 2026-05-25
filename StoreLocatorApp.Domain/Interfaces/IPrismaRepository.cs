using StoreLocatorApp.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Domain.Interfaces
{
    public interface IPrismaRepository
    {
        Task<ShopSession?> GetPrismaShopAsync(string shopName);
    }
}
