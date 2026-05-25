using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Add_RetailerSChema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<int>(
                name: "LocationId",
                table: "OperationHours",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AddColumn<int>(
                name: "RetailerLocationId",
                table: "OperationHours",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "RetailerMasters",
                columns: table => new
                {
                    RetailerMasterId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Logo = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RetailerMasters", x => x.RetailerMasterId);
                });

            migrationBuilder.CreateTable(
                name: "RetailerLocations",
                columns: table => new
                {
                    RetailerLocationId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    RetailerMasterId = table.Column<int>(type: "int", nullable: false),
                    Address1 = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Address2 = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    City = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    State = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Zipcode = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PhoneNumber = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    MapURL = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    StoreLink = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FirstUpdated = table.Column<DateTime>(type: "datetime2", nullable: false),
                    LastUpdated = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RetailerLocations", x => x.RetailerLocationId);
                    table.ForeignKey(
                        name: "FK_RetailerLocations_RetailerMasters_RetailerMasterId",
                        column: x => x.RetailerMasterId,
                        principalTable: "RetailerMasters",
                        principalColumn: "RetailerMasterId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Retailers",
                columns: table => new
                {
                    RetailerMasterId = table.Column<int>(type: "int", nullable: false),
                    ShopId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Retailers", x => new { x.ShopId, x.RetailerMasterId });
                    table.ForeignKey(
                        name: "FK_Retailers_RetailerMasters_RetailerMasterId",
                        column: x => x.RetailerMasterId,
                        principalTable: "RetailerMasters",
                        principalColumn: "RetailerMasterId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Retailers_Shops_ShopId",
                        column: x => x.ShopId,
                        principalTable: "Shops",
                        principalColumn: "ShopId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_OperationHours_RetailerLocationId",
                table: "OperationHours",
                column: "RetailerLocationId");

            migrationBuilder.CreateIndex(
                name: "IX_RetailerLocations_RetailerMasterId",
                table: "RetailerLocations",
                column: "RetailerMasterId");

            migrationBuilder.CreateIndex(
                name: "IX_Retailers_RetailerMasterId",
                table: "Retailers",
                column: "RetailerMasterId");

            migrationBuilder.AddForeignKey(
                name: "FK_OperationHours_RetailerLocations_RetailerLocationId",
                table: "OperationHours",
                column: "RetailerLocationId",
                principalTable: "RetailerLocations",
                principalColumn: "RetailerLocationId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_OperationHours_RetailerLocations_RetailerLocationId",
                table: "OperationHours");

            migrationBuilder.DropTable(
                name: "RetailerLocations");

            migrationBuilder.DropTable(
                name: "Retailers");

            migrationBuilder.DropTable(
                name: "RetailerMasters");

            migrationBuilder.DropIndex(
                name: "IX_OperationHours_RetailerLocationId",
                table: "OperationHours");

            migrationBuilder.DropColumn(
                name: "RetailerLocationId",
                table: "OperationHours");

            migrationBuilder.AlterColumn<int>(
                name: "LocationId",
                table: "OperationHours",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);
        }
    }
}
