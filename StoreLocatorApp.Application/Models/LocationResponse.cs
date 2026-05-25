using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Common.Models;
using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.Models
{
    public class LocationResponse
    {
        public string Id { get; set; } = string.Empty;

        [Required]
        public required string Location { get; set; }

        [Required]
        public required AddressDTO Address { get; set; }

        public string? Phone { get; set; }

        public string? Website { get; set; }

        public List<SocialMediaDTO>? Socials { get; set; }

        public List<OperationHourDTO> Hrs { get; set; } = new();

        public string? Logo { get; set; }

        [Required]
        public required MarkerDTO Marker { get; set; }

        public List<string>? Tags { get; set; }

        public bool Visible { get; set; }

        [Required]
        public required string Source { get; set; }

        public DateTime? Added { get; set; }

        public DateTime? Updated { get; set; }
        public string? Latitude { get; set; }
        public string? Longitude { get; set; }
        public string? Directions { get; set; }
    }
}
