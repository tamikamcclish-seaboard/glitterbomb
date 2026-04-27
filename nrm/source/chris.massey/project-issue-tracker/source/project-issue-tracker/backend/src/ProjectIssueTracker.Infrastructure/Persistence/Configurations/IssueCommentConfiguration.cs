using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Infrastructure.Persistence.Configurations;

public class IssueCommentConfiguration : IEntityTypeConfiguration<IssueComment>
{
    public void Configure(EntityTypeBuilder<IssueComment> builder)
    {
        builder.HasKey(e => e.Id);

        builder.Property(e => e.AuthorUpn)
               .IsRequired()
               .HasMaxLength(256);

        builder.HasOne(e => e.Issue)
               .WithMany(i => i.Comments)
               .HasForeignKey(e => e.IssueId)
               .OnDelete(DeleteBehavior.Cascade);
    }
}
