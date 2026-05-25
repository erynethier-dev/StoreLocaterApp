using StoreLocatorApp.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Domain.Interfaces
{
    public interface IMapDesignerRepository
    {
        Task<MapDesigner?> GetMapDesignerAsync(int shopId);
        Task<MapDesigner> CreateMapDesignerAsync(MapDesigner mapDesigner);
        Task<MapDesigner> UpdateMapDesignerAsync(MapDesigner mapDesigner);
    }
}
