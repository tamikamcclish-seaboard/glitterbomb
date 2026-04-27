using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UsdaReportManagement.Api.Data.Migrations;

/// <inheritdoc />
public partial class AddSchedulingMetadata : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // Add IsForPriorDay column (NOT NULL with default false)
        migrationBuilder.AddColumn<bool>(
            name: "IsForPriorDay",
            table: "UsdaReports",
            type: "bit",
            nullable: false,
            defaultValue: false);

        // Add DayOfWeek column (NOT NULL with default 'Workdays')
        migrationBuilder.AddColumn<string>(
            name: "DayOfWeek",
            table: "UsdaReports",
            type: "nvarchar(20)",
            maxLength: 20,
            nullable: false,
            defaultValue: "Workdays");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "IsForPriorDay",
            table: "UsdaReports");

        migrationBuilder.DropColumn(
            name: "DayOfWeek",
            table: "UsdaReports");
    }
}
