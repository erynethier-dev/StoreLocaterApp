using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class UpdateSchema_Settings_SearchFilters : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_SearchFilters_Settings_SettingsId",
                table: "SearchFilters");

            migrationBuilder.RenameColumn(
                name: "SettingsId",
                table: "SearchFilters",
                newName: "ShopId");

            migrationBuilder.RenameIndex(
                name: "IX_SearchFilters_SettingsId",
                table: "SearchFilters",
                newName: "IX_SearchFilters_ShopId");

            migrationBuilder.AddForeignKey(
                name: "FK_SearchFilters_Shops_ShopId",
                table: "SearchFilters",
                column: "ShopId",
                principalTable: "Shops",
                principalColumn: "ShopId",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_SearchFilters_Shops_ShopId",
                table: "SearchFilters");

            migrationBuilder.RenameColumn(
                name: "ShopId",
                table: "SearchFilters",
                newName: "SettingsId");

            migrationBuilder.RenameIndex(
                name: "IX_SearchFilters_ShopId",
                table: "SearchFilters",
                newName: "IX_SearchFilters_SettingsId");

            migrationBuilder.AddForeignKey(
                name: "FK_SearchFilters_Settings_SettingsId",
                table: "SearchFilters",
                column: "SettingsId",
                principalTable: "Settings",
                principalColumn: "SettingsId",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
