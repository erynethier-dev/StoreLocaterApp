using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSchema_ShopifyB2B : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "FaireRetailerId",
                table: "Locations",
                type: "nvarchar(450)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldNullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ShopifyB2BOrderId",
                table: "Locations",
                type: "nvarchar(450)",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ShopifyB2Bs",
                columns: table => new
                {
                    ShopifyB2BId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ShopId = table.Column<int>(type: "int", nullable: false),
                    IsSameB2BStore = table.Column<bool>(type: "bit", nullable: false),
                    B2BStoreUrl = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    AccessToken = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    LastSynced = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ShopifyB2Bs", x => x.ShopifyB2BId);
                    table.ForeignKey(
                        name: "FK_ShopifyB2Bs_Shops_ShopId",
                        column: x => x.ShopId,
                        principalTable: "Shops",
                        principalColumn: "ShopId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Locations_FaireRetailerId",
                table: "Locations",
                column: "FaireRetailerId");

            migrationBuilder.CreateIndex(
                name: "IX_Locations_ShopifyB2BOrderId",
                table: "Locations",
                column: "ShopifyB2BOrderId");

            migrationBuilder.CreateIndex(
                name: "IX_ShopifyB2Bs_ShopId",
                table: "ShopifyB2Bs",
                column: "ShopId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ShopifyB2Bs");

            migrationBuilder.DropIndex(
                name: "IX_Locations_FaireRetailerId",
                table: "Locations");

            migrationBuilder.DropIndex(
                name: "IX_Locations_ShopifyB2BOrderId",
                table: "Locations");

            migrationBuilder.DropColumn(
                name: "ShopifyB2BOrderId",
                table: "Locations");

            migrationBuilder.AlterColumn<string>(
                name: "FaireRetailerId",
                table: "Locations",
                type: "nvarchar(max)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(450)",
                oldNullable: true);
        }
    }
}
