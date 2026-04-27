using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Infrastructure.Persistence.Configurations;

public class IssueMilestoneConfiguration : IEntityTypeConfiguration<IssueMilestone>
{
    public void Configure(EntityTypeBuilder<IssueMilestone> builder)
    {
        builder.HasKey(e => e.IssueId);

        builder.Property(e => e.LinkedByUpn)
               .IsRequired()
               .HasMaxLength(256);

        builder.HasOne(e => e.Milestone)
               .WithMany(m => m.IssueMilestones)
               .HasForeignKey(e => e.MilestoneId)
               .OnDelete(DeleteBehavior.Restrict);
    }
}
