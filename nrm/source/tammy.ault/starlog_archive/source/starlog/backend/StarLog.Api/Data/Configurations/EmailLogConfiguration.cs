using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StarLog.Api.Models;

namespace StarLog.Api.Data.Configurations;

public class EmailLogConfiguration : IEntityTypeConfiguration<EmailLog>
{
    public void Configure(EntityTypeBuilder<EmailLog> builder)
    {
        builder.ToTable("EmailLogs");

        builder.HasKey(e => e.Id);

        builder.Property(e => e.WeekStartDate)
            .IsRequired();

        builder.Property(e => e.SentAt)
            .HasColumnType("datetime2")
            .IsRequired();

        builder.Property(e => e.EmailType)
            .HasMaxLength(30)
            .HasConversion<string>()
            .IsRequired();

        builder.Property(e => e.Success)
            .IsRequired();

        // Relationships
        builder.HasOne(e => e.User)
            .WithMany(u => u.EmailLogs)
            .HasForeignKey(e => e.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        // Indexes
        builder.HasIndex(e => new { e.UserId, e.WeekStartDate });
    }
}
