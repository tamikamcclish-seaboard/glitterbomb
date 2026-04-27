using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;

namespace StarLog.Api.Data.Configurations;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("Users");

        builder.HasKey(u => u.Id);

        builder.Property(u => u.EntraObjectId)
            .HasMaxLength(128)
            .IsRequired();

        builder.Property(u => u.Email)
            .HasMaxLength(256)
            .IsRequired();

        builder.Property(u => u.DisplayName)
            .HasMaxLength(256)
            .IsRequired();

        builder.Property(u => u.ResourceType)
            .HasMaxLength(10)
            .HasConversion<string>()
            .IsRequired();

        builder.Property(u => u.Role)
            .HasMaxLength(20)
            .HasConversion<string>()
            .HasDefaultValue(UserRole.Resource)
            .IsRequired();

        builder.Property(u => u.IsActive)
            .HasDefaultValue(true)
            .IsRequired();

        builder.Property(u => u.CreatedAt)
            .HasColumnType("datetime2")
            .IsRequired();

        builder.Property(u => u.UpdatedAt)
            .HasColumnType("datetime2")
            .IsRequired();

        // Self-referencing manager relationship
        builder.HasOne(u => u.Manager)
            .WithMany(u => u.DirectReports)
            .HasForeignKey(u => u.ManagerId)
            .OnDelete(DeleteBehavior.Restrict);

        // Indexes
        builder.HasIndex(u => u.EntraObjectId).IsUnique();
        builder.HasIndex(u => u.ManagerId);
        builder.HasIndex(u => u.Role);

        // Global query filter for soft delete
        builder.HasQueryFilter(u => u.IsActive);
    }
}
