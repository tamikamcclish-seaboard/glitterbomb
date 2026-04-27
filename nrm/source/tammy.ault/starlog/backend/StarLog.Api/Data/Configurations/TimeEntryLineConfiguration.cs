using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StarLog.Api.Models;

namespace StarLog.Api.Data.Configurations;

public class TimeEntryLineConfiguration : IEntityTypeConfiguration<TimeEntryLine>
{
    public void Configure(EntityTypeBuilder<TimeEntryLine> builder)
    {
        builder.ToTable("TimeEntryLines");

        builder.HasKey(l => l.Id);

        builder.Property(l => l.Monday)
            .HasColumnType("decimal(4,2)")
            .HasDefaultValue(0m)
            .IsRequired();

        builder.Property(l => l.Tuesday)
            .HasColumnType("decimal(4,2)")
            .HasDefaultValue(0m)
            .IsRequired();

        builder.Property(l => l.Wednesday)
            .HasColumnType("decimal(4,2)")
            .HasDefaultValue(0m)
            .IsRequired();

        builder.Property(l => l.Thursday)
            .HasColumnType("decimal(4,2)")
            .HasDefaultValue(0m)
            .IsRequired();

        builder.Property(l => l.Friday)
            .HasColumnType("decimal(4,2)")
            .HasDefaultValue(0m)
            .IsRequired();

        builder.Property(l => l.EstimatedHours)
            .HasColumnType("decimal(5,2)")
            .HasDefaultValue(0m)
            .IsRequired();

        builder.Property(l => l.Notes)
            .HasMaxLength(1000);

        builder.Property(l => l.CreatedAt)
            .HasColumnType("datetime2")
            .IsRequired();

        builder.Property(l => l.UpdatedAt)
            .HasColumnType("datetime2")
            .IsRequired();

        // Relationships
        builder.HasOne(l => l.TimeEntry)
            .WithMany(te => te.Lines)
            .HasForeignKey(l => l.TimeEntryId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(l => l.Project)
            .WithMany(p => p.TimeEntryLines)
            .HasForeignKey(l => l.ProjectId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(l => l.TaskItem)
            .WithMany(t => t.TimeEntryLines)
            .HasForeignKey(l => l.TaskId)
            .OnDelete(DeleteBehavior.Restrict);

        // Indexes
        builder.HasIndex(l => l.TimeEntryId);
        builder.HasIndex(l => l.TaskId);
        builder.HasIndex(l => l.ProjectId);
    }
}
