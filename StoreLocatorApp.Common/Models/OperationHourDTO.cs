using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Common.Models
{
    /// <summary>
    /// Represents the operating hours for a specific day.
    /// </summary>
    public class OperationHourDTO
    {
        /// <summary>
        /// The day of the week for the operating hours (e.g., Monday, Tuesday).
        /// </summary>
        [Required]
        public required string DayOfWeek { get; set; }

        /// <summary>
        /// The starting time (from) of operation. This field can be null if the location is closed.
        /// </summary>
        public string? From { get; set; }

        /// <summary>
        /// The ending time (to) of operation. This field can be null if the location is closed.
        /// </summary>
        public string? To { get; set; }

        /// <summary>
        /// Indicates whether the operating hours are visible (e.g., location is open).
        /// </summary>
        public bool Visible { get; set; }
    }
}
