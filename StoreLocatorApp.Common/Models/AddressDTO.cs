using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Common.Models
{
    /// <summary>
    /// Represents an address for a location.
    /// </summary>
    public class AddressDTO
    {
        /// <summary>
        /// The primary address line.
        /// </summary>
        [Required]
        public required string Address1 { get; set; }

        /// <summary>
        /// The secondary address line (optional).
        /// </summary>
        public string? Address2 { get; set; }

        /// <summary>
        /// The city of the address.
        /// </summary>
        [Required]
        public required string City { get; set; }

        /// <summary>
        /// The state of the address.
        /// </summary>
        [Required]
        public required string State { get; set; }

        /// <summary>
        /// The ZIP code of the address.
        /// </summary>
        [Required]
        public required string Zipcode { get; set; }
    }
}
