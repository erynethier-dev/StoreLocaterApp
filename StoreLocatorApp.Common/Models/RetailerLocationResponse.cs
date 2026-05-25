using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Common.Models
{
    public class RetailerLocationResponse
    {
        public string Id { get; set; } = string.Empty;
        public string RetailerName { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public AddressDTO? Address { get; set; }
        public string? Phone { get; set; }
        public string? Website { get; set; }
        public List<SocialMediaDTO> Socials { get; set; } = new();
        public List<OperationHourDTO> Hrs { get; set; } = new();
        public string? Logo { get; set; }
        public MarkerDTO? Marker { get; set; }
        public List<string> Tags { get; set; } = new();
        public bool Visible { get; set; }
        public string? Source { get; set; }
        public DateTime? Added { get; set; }
        public DateTime? Updated { get; set; }
        public string? Latitude { get; set; }
        public string? Longitude { get; set; }
        public string? Directions { get; set; }
        public string? CustomPopupMessage { get; set; }
    }
}
