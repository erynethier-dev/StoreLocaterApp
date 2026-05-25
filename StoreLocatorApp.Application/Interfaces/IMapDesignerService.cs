using StoreLocatorApp.Application.DTOs;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Interfaces
{
    public interface IMapDesignerService
    {
        Task<MapDesignerDTO?> GetMapDesignerAsync();
        Task<MapDesignerDTO> CreateMapDesignerAsync(MapDesignerDTO mapDesigner);
        Task<MapDesignerDTO> UpdateMapDesignerAsync(MapDesignerDTO mapDesigner);
    }
}
