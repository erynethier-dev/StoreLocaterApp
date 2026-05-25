using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Models
{
    public class SubscriptionRequest
    {
        public int planId { get; set; }
        [Required]
        public required string AccessToken { get; set; }
    }
}
