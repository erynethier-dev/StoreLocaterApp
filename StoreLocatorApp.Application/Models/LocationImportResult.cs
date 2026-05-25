using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Models
{
    public class LocationImportResult
    {
        public int SuccessCount { get; set; } = 0;
        public List<LocationImportError> Errors { get; set; } = new();
    }

    public class LocationImportError
    {
        public int RowNumber { get; set; }
        public string LocationName { get; set; } = string.Empty;
        public string Error { get; set; } = string.Empty;
    }
}
