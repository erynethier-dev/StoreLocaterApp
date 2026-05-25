using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class UpdateTbl_Settings_AddIndex_RetailerLocation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Plan",
                table: "Settings");

            migrationBuilder.AlterColumn<string>(
                name: "Category",
                table: "RetailerMasters",
                type: "nvarchar(450)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Zipcode",
                table: "RetailerLocations",
                type: "nvarchar(450)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AlterColumn<string>(
                name: "State",
                table: "RetailerLocations",
                type: "nvarchar(450)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AlterColumn<string>(
                name: "LocationName",
                table: "RetailerLocations",
                type: "nvarchar(450)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AlterColumn<string>(
                name: "City",
                table: "RetailerLocations",
                type: "nvarchar(450)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.CreateIndex(
                name: "IX_RM_Category",
                table: "RetailerMasters",
                column: "Category");

            migrationBuilder.CreateIndex(
                name: "IX_RL_City",
                table: "RetailerLocations",
                column: "City");

            migrationBuilder.CreateIndex(
                name: "IX_RL_LocationName",
                table: "RetailerLocations",
                column: "LocationName");

            migrationBuilder.CreateIndex(
                name: "IX_RL_State",
                table: "RetailerLocations",
                column: "State");

            migrationBuilder.CreateIndex(
                name: "IX_RL_Zipcode",
                table: "RetailerLocations",
                column: "Zipcode");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_RM_Category",
                table: "RetailerMasters");

            migrationBuilder.DropIndex(
                name: "IX_RL_City",
                table: "RetailerLocations");

            migrationBuilder.DropIndex(
                name: "IX_RL_LocationName",
                table: "RetailerLocations");

            migrationBuilder.DropIndex(
                name: "IX_RL_State",
                table: "RetailerLocations");

            migrationBuilder.DropIndex(
                name: "IX_RL_Zipcode",
                table: "RetailerLocations");

            migrationBuilder.AddColumn<string>(
                name: "Plan",
                table: "Settings",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AlterColumn<string>(
                name: "Category",
                table: "RetailerMasters",
                type: "nvarchar(max)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Zipcode",
                table: "RetailerLocations",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)");

            migrationBuilder.AlterColumn<string>(
                name: "State",
                table: "RetailerLocations",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)");

            migrationBuilder.AlterColumn<string>(
                name: "LocationName",
                table: "RetailerLocations",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)");

            migrationBuilder.AlterColumn<string>(
                name: "City",
                table: "RetailerLocations",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)");
        }
    }
}
