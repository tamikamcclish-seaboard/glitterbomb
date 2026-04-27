using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UsdaReportManagement.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddBrowserUrl : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "BrowserUrl",
                table: "UsdaReports",
                type: "nvarchar(2000)",
                maxLength: 2000,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BrowserUrl",
                table: "UsdaReports");
        }
    }
}
