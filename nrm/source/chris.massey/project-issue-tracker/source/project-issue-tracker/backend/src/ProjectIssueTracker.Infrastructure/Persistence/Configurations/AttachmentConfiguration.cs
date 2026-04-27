using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;

namespace ProjectIssueTracker.Infrastructure.Persistence.Configurations;

public class AttachmentConfiguration : IEntityTypeConfiguration<Attachment>
{
    public void Configure(EntityTypeBuilder<Attachment> builder)
    {
        builder.HasKey(e => e.Id);

        builder.Property(e => e.OriginalFilename)
               .IsRequired()
               .HasMaxLength(500);

        builder.Property(e => e.StoragePath)
               .IsRequired()
               .HasMaxLength(1000);

        builder.Property(e => e.MimeType)
               .IsRequired()
               .HasMaxLength(200);

        builder.Property(e => e.UploadedByUpn)
               .IsRequired()
               .HasMaxLength(256);

        builder.Property(e => e.AttachmentType)
               .HasConversion<string>();

        builder.HasOne(e => e.Issue)
               .WithMany(i => i.Attachments)
               .HasForeignKey(e => e.IssueId)
               .OnDelete(DeleteBehavior.Cascade);
    }
}
