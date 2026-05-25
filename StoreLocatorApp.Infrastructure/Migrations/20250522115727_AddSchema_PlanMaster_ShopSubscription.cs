using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSchema_PlanMaster_ShopSubscription : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PlanMasters",
                columns: table => new
                {
                    PlanMasterId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PlanName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    TrialDays = table.Column<int>(type: "int", nullable: false),
                    MaxLocations = table.Column<int>(type: "int", nullable: false),
                    IsFree = table.Column<bool>(type: "bit", nullable: false),
                    SearchFilters = table.Column<bool>(type: "bit", nullable: false),
                    GMap = table.Column<bool>(type: "bit", nullable: false),
                    BulkImport = table.Column<bool>(type: "bit", nullable: false),
                    FaireIntegration = table.Column<bool>(type: "bit", nullable: false),
                    RetailerLocations = table.Column<bool>(type: "bit", nullable: false),
                    ShopifyB2BIntegrations = table.Column<bool>(type: "bit", nullable: false),
                    PrioritySupport = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PlanMasters", x => x.PlanMasterId);
                });

            migrationBuilder.CreateTable(
                name: "ShopSubscriptions",
                columns: table => new
                {
                    ShopSubscriptionId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ShopId = table.Column<int>(type: "int", nullable: false),
                    PlanId = table.Column<int>(type: "int", nullable: false),
                    ShopifyChargeId = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Status = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PlanStartDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    TrialEndDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedOn = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedOn = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ShopSubscriptions", x => x.ShopSubscriptionId);
                    table.ForeignKey(
                        name: "FK_ShopSubscriptions_PlanMasters_PlanId",
                        column: x => x.PlanId,
                        principalTable: "PlanMasters",
                        principalColumn: "PlanMasterId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ShopSubscriptions_Shops_ShopId",
                        column: x => x.ShopId,
                        principalTable: "Shops",
                        principalColumn: "ShopId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ShopSubscriptions_PlanId",
                table: "ShopSubscriptions",
                column: "PlanId");

            migrationBuilder.CreateIndex(
                name: "IX_ShopSubscriptions_ShopId",
                table: "ShopSubscriptions",
                column: "ShopId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ShopSubscriptions");

            migrationBuilder.DropTable(
                name: "PlanMasters");
        }
    }
}
