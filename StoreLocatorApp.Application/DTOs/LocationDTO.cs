using StoreLocatorApp.Common.Models;
using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.DTOs
{
    /// <summary>
    /// Represents a store location with detailed information including address, contact, and operational details.
    /// </summary>
    public class LocationDTO
    {
        /// <summary>
        /// Gets or sets the unique identifier for the location.
        /// </summary>
        public int Id { get; set; }

        /// <summary>
        /// Gets or sets the name of the location.
        /// </summary>
        [Required]
        public required string Location { get; set; }

        /// <summary>
        /// Gets or sets the address information for the location.
        /// </summary>
        [Required]
        public required AddressDTO Address { get; set; }

        /// <summary>
        /// Gets or sets the contact phone number for the location.
        /// </summary>
        public string? Phone { get; set; }

        /// <summary>
        /// Gets or sets the website URL for the location.
        /// </summary>
        public string? Website { get; set; }

        /// <summary>
        /// Gets or sets the collection of social media profiles related to the location.
        /// </summary>
        public List<SocialMediaDTO>? Socials { get; set; }

        /// <summary>
        /// Gets or sets the operating hours for each day of the week.
        /// </summary>
        public List<OperationHourDTO> Hrs { get; set; } = new();

        /// <summary>
        /// Gets or sets the URL for the logo image of the location.
        /// </summary>
        public string? Logo { get; set; }

        /// <summary>
        /// Gets or sets the marker details used for mapping the location.
        /// </summary>
        [Required]
        public required MarkerDTO Marker { get; set; }

        /// <summary>
        /// Gets or sets the list of tags associated with the location.
        /// </summary>
        public List<string>? Tags { get; set; }

        /// <summary>
        /// Gets or sets a value indicating whether the location is visible to end users.
        /// </summary>
        public bool Visible { get; set; }

        /// <summary>
        /// Gets or sets the source of the location data.
        /// </summary>
        [Required]
        public required string Source { get; set; }

        /// <summary>
        /// Gets or sets the date and time when the location was added (UTC).
        /// </summary>
        public DateTime? Added { get; set; }

        /// <summary>
        /// Gets or sets the date and time when the location was last updated (UTC).
        /// </summary>
        public DateTime? Updated { get; set; }

        public string? Latitude { get; set; }
        public string? Longitude { get; set; }
        public string? Directions { get; set; }
    }
}
