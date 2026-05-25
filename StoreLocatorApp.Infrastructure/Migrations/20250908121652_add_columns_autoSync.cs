using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StoreLocatorApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class add_columns_autoSync : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "SyncFrequencyMasterId",
                table: "ShopifyB2Bs",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SyncType",
                table: "ShopifyB2Bs",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "Manually");

            migrationBuilder.AddColumn<int>(
                name: "SyncFrequencyMasterId",
                table: "Faires",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SyncType",
                table: "Faires",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "Manually");

            migrationBuilder.CreateTable(
                name: "SyncFrequencyMasters",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Text = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CronSetting = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SyncFrequencyMasters", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ShopifyB2Bs_SyncFrequencyMasterId",
                table: "ShopifyB2Bs",
                column: "SyncFrequencyMasterId");

            migrationBuilder.CreateIndex(
                name: "IX_Faires_SyncFrequencyMasterId",
                table: "Faires",
                column: "SyncFrequencyMasterId");

            migrationBuilder.AddForeignKey(
                name: "FK_Faires_SyncFrequencyMasters_SyncFrequencyMasterId",
                table: "Faires",
                column: "SyncFrequencyMasterId",
                principalTable: "SyncFrequencyMasters",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ShopifyB2Bs_SyncFrequencyMasters_SyncFrequencyMasterId",
                table: "ShopifyB2Bs",
                column: "SyncFrequencyMasterId",
                principalTable: "SyncFrequencyMasters",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Faires_SyncFrequencyMasters_SyncFrequencyMasterId",
                table: "Faires");

            migrationBuilder.DropForeignKey(
                name: "FK_ShopifyB2Bs_SyncFrequencyMasters_SyncFrequencyMasterId",
                table: "ShopifyB2Bs");

            migrationBuilder.DropTable(
                name: "SyncFrequencyMasters");

            migrationBuilder.DropIndex(
                name: "IX_ShopifyB2Bs_SyncFrequencyMasterId",
                table: "ShopifyB2Bs");

            migrationBuilder.DropIndex(
                name: "IX_Faires_SyncFrequencyMasterId",
                table: "Faires");

            migrationBuilder.DropColumn(
                name: "SyncFrequencyMasterId",
                table: "ShopifyB2Bs");

            migrationBuilder.DropColumn(
                name: "SyncType",
                table: "ShopifyB2Bs");

            migrationBuilder.DropColumn(
                name: "SyncFrequencyMasterId",
                table: "Faires");

            migrationBuilder.DropColumn(
                name: "SyncType",
                table: "Faires");
        }
    }
}
