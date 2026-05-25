using Microsoft.AspNetCore.Http;
using StoreLocatorApp.Application.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Interfaces
{
    public interface ILocationImportService
    {
        Task<LocationImportResult> ImportLocationsAsync(IFormFile file);
    }
}
