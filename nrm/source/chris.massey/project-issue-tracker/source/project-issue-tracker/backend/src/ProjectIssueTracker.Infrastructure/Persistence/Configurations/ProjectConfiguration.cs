using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;

namespace ProjectIssueTracker.Infrastructure.Persistence.Configurations;

public class ProjectConfiguration : IEntityTypeConfiguration<Project>
{
    public void Configure(EntityTypeBuilder<Project> builder)
    {
        builder.HasKey(e => e.Id);

        builder.Property(e => e.ProjectCode)
               .IsRequired()
               .HasMaxLength(20);

        builder.Property(e => e.Name)
               .IsRequired()
               .HasMaxLength(200);

        builder.Property(e => e.ProjectManagerUpn)
               .HasMaxLength(256);

        builder.Property(e => e.CreatedByUpn)
               .IsRequired()
               .HasMaxLength(256);

        builder.Property(e => e.Status)
               .HasConversion<string>();

        builder.HasIndex(e => e.ProjectCode)
               .IsUnique();
    }
}
