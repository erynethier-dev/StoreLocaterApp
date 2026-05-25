using StoreLocatorApp.Application.DTOs;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Interfaces.Integrations
{
    public interface IGMapService
    {
        Task<GMapDTO?> GetGMapKeyAsync();
        Task<GMapDTO> UpsertGMapKeyAsync(string apiKey);
    }
}
