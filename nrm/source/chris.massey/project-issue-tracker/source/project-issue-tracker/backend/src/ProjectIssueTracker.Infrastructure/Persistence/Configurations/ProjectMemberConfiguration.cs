using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Infrastructure.Persistence.Configurations;

public class ProjectMemberConfiguration : IEntityTypeConfiguration<ProjectMember>
{
    public void Configure(EntityTypeBuilder<ProjectMember> builder)
    {
        builder.HasKey(e => e.Id);

        builder.Property(e => e.UserUpn)
               .IsRequired()
               .HasMaxLength(256);

        builder.Property(e => e.DisplayName)
               .IsRequired()
               .HasMaxLength(200);

        builder.Property(e => e.Role)
               .IsRequired()
               .HasMaxLength(50);

        builder.Property(e => e.AddedByUpn)
               .IsRequired()
               .HasMaxLength(256);

        builder.HasOne(e => e.Project)
               .WithMany(p => p.ProjectMembers)
               .HasForeignKey(e => e.ProjectId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(e => new { e.ProjectId, e.UserUpn })
               .IsUnique();
    }
}
