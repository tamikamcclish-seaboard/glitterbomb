using Microsoft.EntityFrameworkCore;
using UsdaReportManagement.Api.Models;

namespace UsdaReportManagement.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<UsdaReport> UsdaReports => Set<UsdaReport>();
    public DbSet<ReportInactivation> ReportInactivations => Set<ReportInactivation>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<UsdaReport>(e =>
        {
            e.HasKey(r => r.ReportId);
            e.Property(r => r.ReportId).HasDefaultValueSql("NEWID()");
            e.Property(r => r.ReportName).HasMaxLength(255).IsRequired();
            e.Property(r => r.ReportProgram).HasMaxLength(50).IsRequired();
            e.Property(r => r.UsdaCategory).HasMaxLength(255).IsRequired();
            e.Property(r => r.SourceUrl).HasMaxLength(2000).IsRequired();
            e.Property(r => r.Frequency).HasMaxLength(50).IsRequired();
            e.Property(r => r.Status).HasMaxLength(20).IsRequired();
            e.Property(r => r.AddedByUpn).HasMaxLength(255).IsRequired();
            e.Property(r => r.AddedByDisplayName).HasMaxLength(255).IsRequired();
            e.Property(r => r.SlugId).HasMaxLength(20).IsRequired();
            e.Property(r => r.SlugNumber).HasMaxLength(10).IsRequired();
            e.Property(r => r.BrowserUrl).HasMaxLength(2000);
            // Case-insensitive unique index on report name
            e.HasIndex(r => r.ReportName).IsUnique().HasDatabaseName("IX_UsdaReports_ReportName_CI")
             .HasFilter(null);
            e.HasOne(r => r.Inactivation).WithOne(i => i.Report)
             .HasForeignKey<ReportInactivation>(i => i.ReportId);
        });

        modelBuilder.Entity<ReportInactivation>(e =>
        {
            e.HasKey(i => i.InactivationId);
            e.Property(i => i.InactivationId).HasDefaultValueSql("NEWID()");
            e.Property(i => i.InactivatedByUpn).HasMaxLength(255).IsRequired();
            e.Property(i => i.InactivatedByDisplayName).HasMaxLength(255).IsRequired();
            e.Property(i => i.Reason).IsRequired();
        });
    }
}
