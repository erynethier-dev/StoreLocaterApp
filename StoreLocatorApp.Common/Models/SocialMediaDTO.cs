using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Common.Models
{
    /// <summary>
    /// Represents a social media profile or page associated with a location.
    /// </summary>
    public class SocialMediaDTO
    {
        /// <summary>
        /// The type of social media platform (e.g., Facebook, Twitter, Instagram).
        /// </summary>
        public string? Type { get; set; }

        /// <summary>
        /// The URL for the social media profile or page.
        /// </summary>
        public string? Url { get; set; }
    }
}
