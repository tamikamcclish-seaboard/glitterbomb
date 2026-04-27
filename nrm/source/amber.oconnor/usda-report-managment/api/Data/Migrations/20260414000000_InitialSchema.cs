using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UsdaReportManagement.Api.Data.Migrations;

/// <inheritdoc />
public partial class InitialSchema : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "UsdaReports",
            columns: table => new
            {
                ReportId = table.Column<Guid>(type: "uniqueidentifier", nullable: false, defaultValueSql: "NEWID()"),
                ReportName = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                ReportProgram = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                UsdaCategory = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                SourceUrl = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                Description = table.Column<string>(type: "nvarchar(max)", nullable: true),
                Frequency = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                DataStartDate = table.Column<DateOnly>(type: "date", nullable: false),
                Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                AddedDate = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                AddedByUpn = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                AddedByDisplayName = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                SlugId = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                SlugNumber = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_UsdaReports", x => x.ReportId);
            });

        migrationBuilder.CreateTable(
            name: "ReportInactivations",
            columns: table => new
            {
                InactivationId = table.Column<Guid>(type: "uniqueidentifier", nullable: false, defaultValueSql: "NEWID()"),
                ReportId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                InactivatedDate = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                InactivatedByUpn = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                InactivatedByDisplayName = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                Reason = table.Column<string>(type: "nvarchar(max)", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ReportInactivations", x => x.InactivationId);
                table.ForeignKey(
                    name: "FK_ReportInactivations_UsdaReports_ReportId",
                    column: x => x.ReportId,
                    principalTable: "UsdaReports",
                    principalColumn: "ReportId",
                    onDelete: ReferentialAction.Cascade);
            });

        // Unique index on ReportId FK (1-to-1 relationship)
        migrationBuilder.CreateIndex(
            name: "IX_ReportInactivations_ReportId",
            table: "ReportInactivations",
            column: "ReportId",
            unique: true);

        // Case-insensitive unique index on report name
        // SQL Server default collation (SQL_Latin1_General_CP1_CI_AS) is already case-insensitive
        migrationBuilder.CreateIndex(
            name: "IX_UsdaReports_ReportName_CI",
            table: "UsdaReports",
            column: "ReportName",
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "ReportInactivations");
        migrationBuilder.DropTable(name: "UsdaReports");
    }
}
