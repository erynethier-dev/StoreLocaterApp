using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddIndex_RetailerMaster_ShopMaster : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_OperationHours_RetailerLocations_RetailerLocationId",
                table: "OperationHours");

            migrationBuilder.AlterColumn<string>(
                name: "ShopName",
                table: "Shops",
                type: "nvarchar(450)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AlterColumn<string>(
                name: "Name",
                table: "RetailerMasters",
                type: "nvarchar(450)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.CreateIndex(
                name: "IX_Shops_ShopName",
                table: "Shops",
                column: "ShopName",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RetailerMasters_Name",
                table: "RetailerMasters",
                column: "Name",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_OperationHours_RetailerLocations_RetailerLocationId",
                table: "OperationHours",
                column: "RetailerLocationId",
                principalTable: "RetailerLocations",
                principalColumn: "RetailerLocationId",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_OperationHours_RetailerLocations_RetailerLocationId",
                table: "OperationHours");

            migrationBuilder.DropIndex(
                name: "IX_Shops_ShopName",
                table: "Shops");

            migrationBuilder.DropIndex(
                name: "IX_RetailerMasters_Name",
                table: "RetailerMasters");

            migrationBuilder.AlterColumn<string>(
                name: "ShopName",
                table: "Shops",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)");

            migrationBuilder.AlterColumn<string>(
                name: "Name",
                table: "RetailerMasters",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)");

            migrationBuilder.AddForeignKey(
                name: "FK_OperationHours_RetailerLocations_RetailerLocationId",
                table: "OperationHours",
                column: "RetailerLocationId",
                principalTable: "RetailerLocations",
                principalColumn: "RetailerLocationId");
        }
    }
}
