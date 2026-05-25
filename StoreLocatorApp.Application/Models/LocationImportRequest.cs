using StoreLocatorApp.Common.Models;

namespace StoreLocatorApp.Application.Models
{
    public class LocationImportRequest
    {
        public required string Location { get; set; }

        public required AddressDTO Address { get; set; }

        public string? Phone { get; set; }

        public string? Website { get; set; }

        public List<OperationHourDTO> Hrs { get; set; } = new();

        public bool Visible { get; set; }

        public required string Source { get; set; }

        public DateTime? Added { get; set; }

        public DateTime? Updated { get; set; }

    }
}
