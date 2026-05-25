using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RetailerLocations_Add_LocationName : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Address2",
                table: "RetailerLocations");

            migrationBuilder.RenameColumn(
                name: "StoreLink",
                table: "RetailerLocations",
                newName: "StoreUrl");

            migrationBuilder.RenameColumn(
                name: "MapURL",
                table: "RetailerLocations",
                newName: "GMapDirection");

            migrationBuilder.AddColumn<string>(
                name: "LocationName",
                table: "RetailerLocations",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LocationName",
                table: "RetailerLocations");

            migrationBuilder.RenameColumn(
                name: "StoreUrl",
                table: "RetailerLocations",
                newName: "StoreLink");

            migrationBuilder.RenameColumn(
                name: "GMapDirection",
                table: "RetailerLocations",
                newName: "MapURL");

            migrationBuilder.AddColumn<string>(
                name: "Address2",
                table: "RetailerLocations",
                type: "nvarchar(max)",
                nullable: true);
        }
    }
}
