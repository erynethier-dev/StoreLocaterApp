using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class SocialMedia
    {
        [Key]
        public int SocialId { get; set; }
        public int LocationId { get; set; }
        public string? Type { get; set; }  // "facebook", "instagram", etc.
        public string? Url { get; set; }

        [ForeignKey("LocationId")]
        public Location? Location { get; set; }
    }
}
