using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Retailers_Tbl_Update : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CustomPopupMessage",
                table: "Retailers",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Tags",
                table: "Retailers",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Category",
                table: "RetailerMasters",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "RetailerStateMapping",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    RetailerMasterId = table.Column<int>(type: "int", nullable: false),
                    ShopId = table.Column<int>(type: "int", nullable: false),
                    State = table.Column<string>(type: "nvarchar(450)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RetailerStateMapping", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RetailerStateMapping_RetailerMasters_RetailerMasterId",
                        column: x => x.RetailerMasterId,
                        principalTable: "RetailerMasters",
                        principalColumn: "RetailerMasterId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_RetailerStateMapping_Shops_ShopId",
                        column: x => x.ShopId,
                        principalTable: "Shops",
                        principalColumn: "ShopId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_RetailerStateMapping_RetailerMasterId",
                table: "RetailerStateMapping",
                column: "RetailerMasterId");

            migrationBuilder.CreateIndex(
                name: "IX_RetailerStateMapping_ShopId_RetailerMasterId_State",
                table: "RetailerStateMapping",
                columns: new[] { "ShopId", "RetailerMasterId", "State" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RetailerStateMapping");

            migrationBuilder.DropColumn(
                name: "CustomPopupMessage",
                table: "Retailers");

            migrationBuilder.DropColumn(
                name: "Tags",
                table: "Retailers");

            migrationBuilder.DropColumn(
                name: "Category",
                table: "RetailerMasters");
        }
    }
}
