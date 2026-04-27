using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StarLog.Api.Models;

namespace StarLog.Api.Data.Configurations;

public class TaskItemConfiguration : IEntityTypeConfiguration<TaskItem>
{
    public void Configure(EntityTypeBuilder<TaskItem> builder)
    {
        builder.ToTable("Tasks");

        builder.HasKey(t => t.Id);

        builder.Property(t => t.Name)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(t => t.Category)
            .HasMaxLength(50)
            .HasConversion<string>()
            .IsRequired();

        builder.Property(t => t.IsActive)
            .HasDefaultValue(true)
            .IsRequired();

        builder.Property(t => t.CreatedAt)
            .HasColumnType("datetime2")
            .IsRequired();

        builder.Property(t => t.UpdatedAt)
            .HasColumnType("datetime2")
            .IsRequired();

        // Relationships
        builder.HasOne(t => t.Project)
            .WithMany(p => p.Tasks)
            .HasForeignKey(t => t.ProjectId)
            .OnDelete(DeleteBehavior.Restrict);

        // Indexes
        builder.HasIndex(t => t.Category);
        builder.HasIndex(t => t.ProjectId);
        builder.HasIndex(t => t.IsActive);

        // Global query filter for soft delete
        builder.HasQueryFilter(t => t.IsActive);
    }
}
