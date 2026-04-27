using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;

namespace StarLog.Api.Data.Configurations;

public class TimeEntryConfiguration : IEntityTypeConfiguration<TimeEntry>
{
    public void Configure(EntityTypeBuilder<TimeEntry> builder)
    {
        builder.ToTable("TimeEntries");

        builder.HasKey(te => te.Id);

        builder.Property(te => te.WeekStartDate)
            .IsRequired();

        builder.Property(te => te.Status)
            .HasMaxLength(20)
            .HasConversion<string>()
            .HasDefaultValue(TimeEntryStatus.Draft)
            .IsRequired();

        builder.Property(te => te.ApprovedAt)
            .HasColumnType("datetime2");

        builder.Property(te => te.SubmittedAt)
            .HasColumnType("datetime2");

        builder.Property(te => te.TotalHours)
            .HasColumnType("decimal(5,2)")
            .HasComputedColumnSql(null); // Will be set via migration SQL

        builder.Property(te => te.CreatedAt)
            .HasColumnType("datetime2")
            .IsRequired();

        builder.Property(te => te.UpdatedAt)
            .HasColumnType("datetime2")
            .IsRequired();

        // Relationships
        builder.HasOne(te => te.User)
            .WithMany(u => u.TimeEntries)
            .HasForeignKey(te => te.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(te => te.ApprovedBy)
            .WithMany(u => u.ApprovedTimeEntries)
            .HasForeignKey(te => te.ApprovedById)
            .OnDelete(DeleteBehavior.Restrict);

        // Indexes
        builder.HasIndex(te => new { te.UserId, te.WeekStartDate }).IsUnique();
        builder.HasIndex(te => te.Status);
        builder.HasIndex(te => te.ApprovedById);
    }
}
