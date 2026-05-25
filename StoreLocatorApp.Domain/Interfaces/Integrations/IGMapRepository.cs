using StoreLocatorApp.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Domain.Interfaces.Integrations
{
    public interface IGMapRepository
    {
        Task<GMap?> GetGMapKeyAsync(int shopId);
        Task<GMap> UpsertGMapKeyAsync(GMap gMap);
    }
}
