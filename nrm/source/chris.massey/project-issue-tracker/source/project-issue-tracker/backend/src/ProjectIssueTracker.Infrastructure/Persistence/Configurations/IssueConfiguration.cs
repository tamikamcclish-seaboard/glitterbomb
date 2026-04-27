using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;

namespace ProjectIssueTracker.Infrastructure.Persistence.Configurations;

public class IssueConfiguration : IEntityTypeConfiguration<Issue>
{
    public void Configure(EntityTypeBuilder<Issue> builder)
    {
        builder.HasKey(e => e.Id);

        builder.Property(e => e.Title)
               .IsRequired()
               .HasMaxLength(500);

        builder.Property(e => e.AssigneeUpn)
               .HasMaxLength(256);

        builder.Property(e => e.CreatedByUpn)
               .IsRequired()
               .HasMaxLength(256);

        builder.Property(e => e.ResolvedByUpn)
               .HasMaxLength(256);

        builder.Property(e => e.Status)
               .HasConversion<string>();

        builder.Property(e => e.Severity)
               .HasConversion<string>();

        builder.Property(e => e.Priority)
               .HasConversion<string>();

        builder.Property(e => e.Category)
               .HasConversion<string>();

        // SQLite-compatible optimistic concurrency token.
        // IsConcurrencyToken() adds RowVersion to the WHERE clause on UPDATE.
        // IsRequired() ensures a non-null value is always present.
        // Values are generated application-side in ProjectIssueTrackerDbContext.SaveChangesAsync.
        builder.Property(e => e.RowVersion)
               .IsConcurrencyToken()
               .IsRequired();

        builder.HasOne(e => e.Project)
               .WithMany(p => p.Issues)
               .HasForeignKey(e => e.ProjectId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(e => e.IssueMilestone)
               .WithOne(im => im.Issue)
               .HasForeignKey<IssueMilestone>(im => im.IssueId)
               .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(e => new { e.ProjectId, e.IssueNumber })
               .IsUnique();
    }
}