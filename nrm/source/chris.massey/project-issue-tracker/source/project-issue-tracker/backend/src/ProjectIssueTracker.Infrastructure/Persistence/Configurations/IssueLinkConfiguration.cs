using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Infrastructure.Persistence.Configurations;

public class IssueLinkConfiguration : IEntityTypeConfiguration<IssueLink>
{
    public void Configure(EntityTypeBuilder<IssueLink> builder)
    {
        builder.HasKey(e => e.Id);

        builder.Property(e => e.LinkType)
               .IsRequired()
               .HasMaxLength(50);

        builder.Property(e => e.CreatedByUpn)
               .IsRequired()
               .HasMaxLength(256);

        builder.HasOne(e => e.SourceIssue)
               .WithMany(i => i.SourceLinks)
               .HasForeignKey(e => e.SourceIssueId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(e => e.TargetIssue)
               .WithMany(i => i.TargetLinks)
               .HasForeignKey(e => e.TargetIssueId)
               .OnDelete(DeleteBehavior.Restrict);
    }
}
