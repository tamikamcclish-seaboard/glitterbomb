using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;

namespace ProjectIssueTracker.Infrastructure.Persistence.Configurations;

public class MilestoneConfiguration : IEntityTypeConfiguration<Milestone>
{
    public void Configure(EntityTypeBuilder<Milestone> builder)
    {
        builder.HasKey(e => e.Id);

        builder.Property(e => e.Name)
               .IsRequired()
               .HasMaxLength(200);

        builder.Property(e => e.CreatedByUpn)
               .IsRequired()
               .HasMaxLength(256);

        builder.Property(e => e.Status)
               .HasConversion<string>();

        builder.HasOne(e => e.Project)
               .WithMany(p => p.Milestones)
               .HasForeignKey(e => e.ProjectId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(e => e.PredecessorMilestone)
               .WithMany()
               .HasForeignKey(e => e.PredecessorMilestoneId)
               .OnDelete(DeleteBehavior.Restrict)
               .IsRequired(false);

        builder.HasIndex(e => new { e.ProjectId, e.Name })
               .IsUnique();
    }
}
