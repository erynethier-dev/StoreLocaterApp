using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Common.Models
{
    /// <summary>
    /// Represents marker details for a location on a map.
    /// </summary>
    public class MarkerDTO
    {
        /// <summary>
        /// Gets or sets the custom marker icon URL or identifier.
        /// </summary>
        public string? Custom { get; set; }

        /// <summary>
        /// Gets or sets the preset marker icon name.
        /// </summary>
        public string? Preset { get; set; }

        /// <summary>
        /// Gets or sets the width of the marker.
        /// </summary>
        [Required]
        public required string Width { get; set; }

        /// <summary>
        /// Gets or sets the height of the marker.
        /// </summary>
        [Required]
        public required string Height { get; set; }

        /// <summary>
        /// Gets or sets the color code or name for the marker.
        /// </summary>
        [Required]
        public required string Color { get; set; }
    }
}
