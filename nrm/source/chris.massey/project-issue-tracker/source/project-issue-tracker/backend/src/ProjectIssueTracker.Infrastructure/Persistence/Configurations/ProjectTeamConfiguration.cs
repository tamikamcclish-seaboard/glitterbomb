using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Infrastructure.Persistence.Configurations;

public class ProjectTeamConfiguration : IEntityTypeConfiguration<ProjectTeam>
{
    public void Configure(EntityTypeBuilder<ProjectTeam> builder)
    {
        builder.HasKey(e => new { e.ProjectId, e.TeamId });

        builder.Property(e => e.AssignedByUpn)
               .IsRequired()
               .HasMaxLength(256);

        builder.HasOne(e => e.Project)
               .WithMany(p => p.ProjectTeams)
               .HasForeignKey(e => e.ProjectId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(e => e.Team)
               .WithMany(t => t.ProjectTeams)
               .HasForeignKey(e => e.TeamId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(e => new { e.ProjectId, e.TeamId })
               .IsUnique();
    }
}
