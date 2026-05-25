using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSchema_integration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Faires",
                columns: table => new
                {
                    FaireId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ShopId = table.Column<int>(type: "int", nullable: false),
                    Enabled = table.Column<bool>(type: "bit", nullable: false),
                    PublicKey = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PrivateKey = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    StoreTypes = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    SyncMethod = table.Column<int>(type: "int", nullable: false),
                    Sync_RangeType = table.Column<int>(type: "int", nullable: false),
                    Sync_Start = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Sync_End = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Faires", x => x.FaireId);
                    table.ForeignKey(
                        name: "FK_Faires_Shops_ShopId",
                        column: x => x.ShopId,
                        principalTable: "Shops",
                        principalColumn: "ShopId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "GMaps",
                columns: table => new
                {
                    GMapId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ShopId = table.Column<int>(type: "int", nullable: false),
                    ApiKey = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GMaps", x => x.GMapId);
                    table.ForeignKey(
                        name: "FK_GMaps_Shops_ShopId",
                        column: x => x.ShopId,
                        principalTable: "Shops",
                        principalColumn: "ShopId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Retailers",
                columns: table => new
                {
                    RetailerId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ShopId = table.Column<int>(type: "int", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Label = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Icon = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Retailers", x => x.RetailerId);
                    table.ForeignKey(
                        name: "FK_Retailers_Shops_ShopId",
                        column: x => x.ShopId,
                        principalTable: "Shops",
                        principalColumn: "ShopId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ShopifyB2Bs",
                columns: table => new
                {
                    ShopifyB2BId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ShopId = table.Column<int>(type: "int", nullable: false),
                    Enabled = table.Column<bool>(type: "bit", nullable: false),
                    IsCustomersHere = table.Column<bool>(type: "bit", nullable: false),
                    PublicKey = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PrivateKey = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    SyncMethod = table.Column<int>(type: "int", nullable: false),
                    SyncType = table.Column<int>(type: "int", nullable: false),
                    Sync_RangeType = table.Column<int>(type: "int", nullable: false),
                    Sync_Start = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Sync_End = table.Column<DateTime>(type: "datetime2", nullable: true)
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
                name: "IX_Faires_ShopId",
                table: "Faires",
                column: "ShopId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GMaps_ShopId",
                table: "GMaps",
                column: "ShopId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Retailers_ShopId",
                table: "Retailers",
                column: "ShopId");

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
                name: "Faires");

            migrationBuilder.DropTable(
                name: "GMaps");

            migrationBuilder.DropTable(
                name: "Retailers");

            migrationBuilder.DropTable(
                name: "ShopifyB2Bs");
        }
    }
}
