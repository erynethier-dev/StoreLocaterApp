using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Add_directions_tblLocations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Directions",
                table: "Locations",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Directions",
                table: "Locations");
        }
    }
}
