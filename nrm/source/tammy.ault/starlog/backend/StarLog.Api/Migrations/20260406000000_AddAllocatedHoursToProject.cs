using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StarLog.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddAllocatedHoursToProject : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "AllocatedHours",
                table: "Projects",
                type: "decimal(7,2)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AllocatedHours",
                table: "Projects");
        }
    }
}
