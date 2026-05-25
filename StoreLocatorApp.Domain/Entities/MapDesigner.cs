using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Domain.Entities
{
    public class MapDesigner
    {
        [Key]
        public int MapDesignerId { get; set; }
        public required int ShopId { get; set; }

        public required string ThemePrimaryColor { get; set; }
        public required string ThemeSecondaryColor { get; set; }
        public required string ThemePrimaryFont { get; set; }
        public required string ThemeSecondaryFont { get; set; }

        public required string MapHeight { get; set; }
        public required string MapWidth { get; set; }
        public string? MapCenter { get; set; }
        public int MapZoomLevel { get; set; }

        public string? MarkerCustom { get; set; }
        public string? MarkerPreset { get; set; }
        public required string MarkerColor { get; set; }
        public required string MarkerHeight { get; set; }
        public required string MarkerWidth { get; set; }

        public required string PopupBackgroundColor { get; set; }
        public required string PopupBorderColor { get; set; }
        public bool PopupShowBorder { get; set; }
        public int PopupBorderRadius { get; set; }
        public required string PopupPrimaryColor { get; set; }
        public required string PopupSecondaryColor { get; set; }
        public required string PopupShadowColor { get; set; }
        public bool PopupShadowEnabled { get; set; }
        public int PopupShadowtransparency { get; set; }
        public int PopupShadowBlurRadius { get; set; }
        public int PopupShadowX { get; set; }
        public int PopupShadowY { get; set; }


        [ForeignKey("ShopId")]
        public ShopMaster? Shop { get; set; }
    }
}
