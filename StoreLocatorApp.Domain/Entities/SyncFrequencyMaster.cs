using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Domain.Entities
{
    public class SyncFrequencyMaster
    {
        [Key]
        public int Id { get; set; }
        public required string Text { get; set; }
        public string? CronSetting { get; set; }

        public List<ShopifyB2B>? ShopifyB2Bs { get; set; }
        public List<Faire>? Faires { get; set; }
    }
}
