using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Infrastructure.Persistence.Configurations;

public class ProjectMemberRoleConfiguration : IEntityTypeConfiguration<ProjectMemberRole>
{
    public void Configure(EntityTypeBuilder<ProjectMemberRole> builder)
    {
        builder.HasKey(e => new { e.ProjectMemberId, e.ProjectRoleId });

        builder.Property(e => e.AssignedByUpn)
               .IsRequired()
               .HasMaxLength(256);

        builder.HasOne(e => e.ProjectMember)
               .WithMany(m => m.ProjectMemberRoles)
               .HasForeignKey(e => e.ProjectMemberId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(e => e.ProjectRole)
               .WithMany(r => r.ProjectMemberRoles)
               .HasForeignKey(e => e.ProjectRoleId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(e => new { e.ProjectMemberId, e.ProjectRoleId })
               .IsUnique();
    }
}
