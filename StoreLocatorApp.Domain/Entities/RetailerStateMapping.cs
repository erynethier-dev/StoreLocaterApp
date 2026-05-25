using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Domain.Entities
{
    public class RetailerStateMapping
    {
        [Key] 
        public int Id { get; set; }
        public int RetailerMasterId { get; set; }
        public int ShopId { get; set; }
        public required string State { get; set; }

        [ForeignKey("RetailerMasterId")]
        public RetailerMaster? RetailerMaster { get; set; }
        [ForeignKey("ShopId")]
        public ShopMaster? Shop { get; set; }
    }
}
