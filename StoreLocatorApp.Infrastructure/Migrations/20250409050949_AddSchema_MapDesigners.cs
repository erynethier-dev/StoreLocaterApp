using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSchema_MapDesigners : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "MapDesigners",
                columns: table => new
                {
                    MapDesignerId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ShopId = table.Column<int>(type: "int", nullable: false),
                    ThemePrimaryColor = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ThemeSecondaryColor = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ThemePrimaryFont = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ThemeSecondaryFont = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    MapHeight = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    MapWidth = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    MapCenter = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    MapZoomLevel = table.Column<int>(type: "int", nullable: false),
                    MarkerCustom = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    MarkerPreset = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    MarkerColor = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    MarkerHeight = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    MarkerWidth = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PopupBackgroundColor = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PopupBorderColor = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PopupShowBorder = table.Column<bool>(type: "bit", nullable: false),
                    PopupBorderRadius = table.Column<int>(type: "int", nullable: false),
                    PopupPrimaryColor = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PopupSecondaryColor = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PopupShadowColor = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PopupShadowEnabled = table.Column<bool>(type: "bit", nullable: false),
                    PopupShadowtransparency = table.Column<int>(type: "int", nullable: false),
                    PopupShadowBlurRadius = table.Column<int>(type: "int", nullable: false),
                    PopupShadowX = table.Column<int>(type: "int", nullable: false),
                    PopupShadowY = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MapDesigners", x => x.MapDesignerId);
                    table.ForeignKey(
                        name: "FK_MapDesigners_Shops_ShopId",
                        column: x => x.ShopId,
                        principalTable: "Shops",
                        principalColumn: "ShopId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_MapDesigners_ShopId",
                table: "MapDesigners",
                column: "ShopId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "MapDesigners");
        }
    }
}
