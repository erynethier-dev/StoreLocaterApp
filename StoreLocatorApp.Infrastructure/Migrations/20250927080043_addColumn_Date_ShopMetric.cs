using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class addColumn_Date_ShopMetric : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropPrimaryKey(
                name: "PK_ShopMetrics",
                table: "ShopMetrics");

            migrationBuilder.DropIndex(
                name: "IX_ShopMetrics_ShopId",
                table: "ShopMetrics");

            migrationBuilder.DropColumn(
                name: "ShopMetricId",
                table: "ShopMetrics");

            migrationBuilder.AddColumn<DateOnly>(
                name: "Date",
                table: "ShopMetrics",
                type: "date",
                nullable: false,
                defaultValueSql: "CAST(GETDATE() AS date)");

            migrationBuilder.AddPrimaryKey(
                name: "PK_ShopMetrics",
                table: "ShopMetrics",
                columns: new[] { "ShopId", "Date" });

            migrationBuilder.CreateIndex(
                name: "IX_ShopMetrics_ShopId_Date",
                table: "ShopMetrics",
                columns: new[] { "ShopId", "Date" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropPrimaryKey(
                name: "PK_ShopMetrics",
                table: "ShopMetrics");

            migrationBuilder.DropIndex(
                name: "IX_ShopMetrics_ShopId_Date",
                table: "ShopMetrics");

            migrationBuilder.DropColumn(
                name: "Date",
                table: "ShopMetrics");

            migrationBuilder.AddColumn<int>(
                name: "ShopMetricId",
                table: "ShopMetrics",
                type: "int",
                nullable: false,
                defaultValue: 0)
                .Annotation("SqlServer:Identity", "1, 1");

            migrationBuilder.AddPrimaryKey(
                name: "PK_ShopMetrics",
                table: "ShopMetrics",
                column: "ShopMetricId");

            migrationBuilder.CreateIndex(
                name: "IX_ShopMetrics_ShopId",
                table: "ShopMetrics",
                column: "ShopId",
                unique: true);
        }
    }
}
