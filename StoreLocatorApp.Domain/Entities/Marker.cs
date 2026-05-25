using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace StoreLocatorApp.Domain.Entities
{
    public class Marker
    {
        [Key]
        public int MarkerId { get; set; }
        public int LocationId { get; set; }
        public string? Custom { get; set; }
        public string? Preset { get; set; }
        public string? Width { get; set; }
        public string? Height { get; set; }
        public string? Color { get; set; }

        [ForeignKey("LocationId")]
        public Location? Location { get; set; }
    }
}
