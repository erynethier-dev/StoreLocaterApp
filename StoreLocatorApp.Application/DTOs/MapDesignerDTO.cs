using System.ComponentModel.DataAnnotations;

namespace StoreLocatorApp.Application.DTOs
{
    public class MapDesignerDTO
    {
        [Required]
        public required string ThemePrimaryColor { get; set; }
        [Required]
        public required string ThemeSecondaryColor { get; set; }
        [Required]
        public required string ThemePrimaryFont { get; set; }
        [Required]
        public required string ThemeSecondaryFont { get; set; }

        [Required]
        public required string MapHeight { get; set; }
        [Required]
        public required string MapWidth { get; set; }
        public string? MapCenter { get; set; }
        public int MapZoomLevel { get; set; }

        public string? MarkerCustom { get; set; }
        public string? MarkerPreset { get; set; }
        [Required]
        public required string MarkerColor { get; set; }
        [Required]
        public required string MarkerHeight { get; set; }
        [Required]
        public required string MarkerWidth { get; set; }

        [Required]
        public required string PopupBackgroundColor { get; set; }
        [Required]
        public required string PopupBorderColor { get; set; }
        public bool PopupShowBorder { get; set; }
        public int PopupBorderRadius { get; set; }
        [Required]
        public required string PopupPrimaryColor { get; set; }
        [Required]
        public required string PopupSecondaryColor { get; set; }
        [Required]
        public required string PopupShadowColor { get; set; }
        public bool PopupShadowEnabled { get; set; }
        public int PopupShadowtransparency { get; set; }
        public int PopupShadowBlurRadius { get; set; }
        public int PopupShadowX { get; set; }
        public int PopupShadowY { get; set; }
    }
}
