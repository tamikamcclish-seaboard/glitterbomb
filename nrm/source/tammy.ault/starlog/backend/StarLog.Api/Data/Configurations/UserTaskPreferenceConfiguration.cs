using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StarLog.Api.Models;

namespace StarLog.Api.Data.Configurations;

public class UserTaskPreferenceConfiguration : IEntityTypeConfiguration<UserTaskPreference>
{
    public void Configure(EntityTypeBuilder<UserTaskPreference> builder)
    {
        builder.ToTable("UserTaskPreferences");

        builder.HasKey(p => p.Id);

        builder.Property(p => p.UsageCount)
            .HasDefaultValue(0)
            .IsRequired();

        builder.Property(p => p.LastUsedAt)
            .HasColumnType("datetime2")
            .IsRequired();

        // Relationships
        builder.HasOne(p => p.User)
            .WithMany(u => u.TaskPreferences)
            .HasForeignKey(p => p.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(p => p.Project)
            .WithMany()
            .HasForeignKey(p => p.ProjectId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(p => p.TaskItem)
            .WithMany(t => t.UserTaskPreferences)
            .HasForeignKey(p => p.TaskId)
            .OnDelete(DeleteBehavior.Restrict);

        // Indexes
        builder.HasIndex(p => new { p.UserId, p.ProjectId, p.TaskId }).IsUnique();
        builder.HasIndex(p => p.UserId);
    }
}
