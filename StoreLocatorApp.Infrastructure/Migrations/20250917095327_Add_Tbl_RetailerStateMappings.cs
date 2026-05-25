using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Add_Tbl_RetailerStateMappings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_RetailerStateMapping_RetailerMasters_RetailerMasterId",
                table: "RetailerStateMapping");

            migrationBuilder.DropForeignKey(
                name: "FK_RetailerStateMapping_Shops_ShopId",
                table: "RetailerStateMapping");

            migrationBuilder.DropPrimaryKey(
                name: "PK_RetailerStateMapping",
                table: "RetailerStateMapping");

            migrationBuilder.RenameTable(
                name: "RetailerStateMapping",
                newName: "RetailerStateMappings");

            migrationBuilder.RenameIndex(
                name: "IX_RetailerStateMapping_ShopId_RetailerMasterId_State",
                table: "RetailerStateMappings",
                newName: "IX_RetailerStateMappings_ShopId_RetailerMasterId_State");

            migrationBuilder.RenameIndex(
                name: "IX_RetailerStateMapping_RetailerMasterId",
                table: "RetailerStateMappings",
                newName: "IX_RetailerStateMappings_RetailerMasterId");

            migrationBuilder.AddPrimaryKey(
                name: "PK_RetailerStateMappings",
                table: "RetailerStateMappings",
                column: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_RetailerStateMappings_RetailerMasters_RetailerMasterId",
                table: "RetailerStateMappings",
                column: "RetailerMasterId",
                principalTable: "RetailerMasters",
                principalColumn: "RetailerMasterId",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_RetailerStateMappings_Shops_ShopId",
                table: "RetailerStateMappings",
                column: "ShopId",
                principalTable: "Shops",
                principalColumn: "ShopId",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_RetailerStateMappings_RetailerMasters_RetailerMasterId",
                table: "RetailerStateMappings");

            migrationBuilder.DropForeignKey(
                name: "FK_RetailerStateMappings_Shops_ShopId",
                table: "RetailerStateMappings");

            migrationBuilder.DropPrimaryKey(
                name: "PK_RetailerStateMappings",
                table: "RetailerStateMappings");

            migrationBuilder.RenameTable(
                name: "RetailerStateMappings",
                newName: "RetailerStateMapping");

            migrationBuilder.RenameIndex(
                name: "IX_RetailerStateMappings_ShopId_RetailerMasterId_State",
                table: "RetailerStateMapping",
                newName: "IX_RetailerStateMapping_ShopId_RetailerMasterId_State");

            migrationBuilder.RenameIndex(
                name: "IX_RetailerStateMappings_RetailerMasterId",
                table: "RetailerStateMapping",
                newName: "IX_RetailerStateMapping_RetailerMasterId");

            migrationBuilder.AddPrimaryKey(
                name: "PK_RetailerStateMapping",
                table: "RetailerStateMapping",
                column: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_RetailerStateMapping_RetailerMasters_RetailerMasterId",
                table: "RetailerStateMapping",
                column: "RetailerMasterId",
                principalTable: "RetailerMasters",
                principalColumn: "RetailerMasterId",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_RetailerStateMapping_Shops_ShopId",
                table: "RetailerStateMapping",
                column: "ShopId",
                principalTable: "Shops",
                principalColumn: "ShopId",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
