using DamcoDocTracker.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace DamcoDocTracker.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Document> Documents => Set<Document>();
    public DbSet<StatusHistory> StatusHistories => Set<StatusHistory>();
    public DbSet<Comment> Comments => Set<Comment>();
    public DbSet<AppSetting> AppSettings => Set<AppSetting>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // --- Document ---
        modelBuilder.Entity<Document>(e =>
        {
            e.ToTable("documents");
            e.HasKey(d => d.Id);
            e.Property(d => d.Id).HasColumnName("id");
            e.Property(d => d.Name).HasColumnName("name").HasMaxLength(255).IsRequired();
            e.Property(d => d.DocumentType).HasColumnName("document_type").HasMaxLength(50).IsRequired();
            e.Property(d => d.DateReceived).HasColumnName("date_received").IsRequired();
            e.Property(d => d.Notes).HasColumnName("notes").HasColumnType("nvarchar(max)");
            e.Property(d => d.CurrentStatus).HasColumnName("current_status").HasMaxLength(50).IsRequired().HasDefaultValue("Received");
            e.Property(d => d.CreatedAt).HasColumnName("created_at").IsRequired().HasDefaultValueSql("GETUTCDATE()");
            e.Property(d => d.CreatedBy).HasColumnName("created_by").HasMaxLength(255).IsRequired();
            e.Property(d => d.UpdatedAt).HasColumnName("updated_at").IsRequired().HasDefaultValueSql("GETUTCDATE()")
                .ValueGeneratedOnAddOrUpdate();

            e.HasIndex(d => d.CurrentStatus).HasDatabaseName("idx_documents_status");
            e.HasIndex(d => d.DocumentType).HasDatabaseName("idx_documents_type");
            e.HasIndex(d => d.UpdatedAt).IsDescending().HasDatabaseName("idx_documents_updated");
        });

        // --- StatusHistory ---
        modelBuilder.Entity<StatusHistory>(e =>
        {
            e.ToTable("status_history");
            e.HasKey(s => s.Id);
            e.Property(s => s.Id).HasColumnName("id");
            e.Property(s => s.DocumentId).HasColumnName("document_id").IsRequired();
            e.Property(s => s.Status).HasColumnName("status").HasMaxLength(50).IsRequired();
            e.Property(s => s.ChangedBy).HasColumnName("changed_by").HasMaxLength(255).IsRequired();
            e.Property(s => s.ChangedAt).HasColumnName("changed_at").IsRequired().HasDefaultValueSql("GETUTCDATE()");
            e.Property(s => s.Comment).HasColumnName("comment").HasColumnType("nvarchar(max)");

            e.HasOne(s => s.Document)
                .WithMany(d => d.StatusHistories)
                .HasForeignKey(s => s.DocumentId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(s => new { s.DocumentId, s.ChangedAt }).IsDescending(false, true)
                .HasDatabaseName("idx_status_history_document");
        });

        // --- Comment ---
        modelBuilder.Entity<Comment>(e =>
        {
            e.ToTable("comments");
            e.HasKey(c => c.Id);
            e.Property(c => c.Id).HasColumnName("id");
            e.Property(c => c.DocumentId).HasColumnName("document_id").IsRequired();
            e.Property(c => c.Body).HasColumnName("body").HasColumnType("nvarchar(max)").IsRequired();
            e.Property(c => c.AuthorName).HasColumnName("author_name").HasMaxLength(255).IsRequired();
            e.Property(c => c.AuthorEmail).HasColumnName("author_email").HasMaxLength(255).IsRequired();
            e.Property(c => c.CreatedAt).HasColumnName("created_at").IsRequired().HasDefaultValueSql("GETUTCDATE()");

            e.HasOne(c => c.Document)
                .WithMany(d => d.Comments)
                .HasForeignKey(c => c.DocumentId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(c => new { c.DocumentId, c.CreatedAt }).IsDescending(false, true)
                .HasDatabaseName("idx_comments_document");
        });

        // --- AppSetting ---
        modelBuilder.Entity<AppSetting>(e =>
        {
            e.ToTable("app_settings");
            e.HasKey(a => a.SettingKey);
            e.Property(a => a.SettingKey).HasColumnName("setting_key").HasMaxLength(100);
            e.Property(a => a.SettingValue).HasColumnName("setting_value").HasMaxLength(500).IsRequired();
            e.Property(a => a.UpdatedAt).HasColumnName("updated_at").IsRequired().HasDefaultValueSql("GETUTCDATE()")
                .ValueGeneratedOnAddOrUpdate();
            e.Property(a => a.UpdatedBy).HasColumnName("updated_by").HasMaxLength(255);

            // Seed default aging threshold
            e.HasData(new AppSetting
            {
                SettingKey = "aging_threshold_days",
                SettingValue = "2",
                UpdatedAt = new DateTime(2026, 4, 7, 0, 0, 0, DateTimeKind.Utc)
            });
        });
    }
}
