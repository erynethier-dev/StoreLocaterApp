using Microsoft.AspNetCore.Http;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Models
{
    public class ImportRetailerLocationsRequest
    {
        [Required]
        public required IFormFile File { get; set; }

        [Required]
        public required int RetailerId { get; set; }
    }
}
