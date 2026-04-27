using Microsoft.EntityFrameworkCore;
using WorkCockpit.Api.Models;

namespace WorkCockpit.Api.Data;

public class WorkCockpitDbContext : DbContext
{
    public WorkCockpitDbContext(DbContextOptions<WorkCockpitDbContext> options) : base(options) { }

    public DbSet<WorkItem> WorkItems => Set<WorkItem>();
    public DbSet<UpdateLogEntry> UpdateLogEntries => Set<UpdateLogEntry>();
    public DbSet<StatusHistory> StatusHistories => Set<StatusHistory>();
    public DbSet<TimeInStatusRecord> TimeInStatusRecords => Set<TimeInStatusRecord>();
    public DbSet<Settings> Settings => Set<Settings>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // WorkItem
        modelBuilder.Entity<WorkItem>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Title).HasMaxLength(200).IsRequired();
            e.Property(x => x.SourceOrigin).HasMaxLength(500);
            e.Property(x => x.Status).HasMaxLength(50).IsRequired();
            e.Property(x => x.Priority).HasMaxLength(20).IsRequired();
            e.Property(x => x.Description).HasMaxLength(4000);
            e.Property(x => x.AssigneeName).HasMaxLength(200);
            e.Property(x => x.ClosureNote).HasMaxLength(2000);

            // Global soft-delete filter
            e.HasQueryFilter(x => !x.IsDeleted);

            // Indexes
            e.HasIndex(x => x.Status);
            e.HasIndex(x => x.Priority);
            e.HasIndex(x => x.AssigneeId);
            e.HasIndex(x => x.IsDeleted);
            e.HasIndex(x => x.CreatedAt);
        });

        // UpdateLogEntry — append-only, no cascade delete
        modelBuilder.Entity<UpdateLogEntry>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.EntryType).HasMaxLength(50).IsRequired();
            e.Property(x => x.EntryText).HasMaxLength(4000).IsRequired();
            e.Property(x => x.AuthorDisplayName).HasMaxLength(200).IsRequired();
            e.HasIndex(x => new { x.WorkItemId, x.CreatedAt });
            e.HasOne(x => x.WorkItem)
             .WithMany(x => x.UpdateLog)
             .HasForeignKey(x => x.WorkItemId)
             .OnDelete(DeleteBehavior.ClientNoAction);
        });

        // StatusHistory
        modelBuilder.Entity<StatusHistory>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.ToStatus).HasMaxLength(50).IsRequired();
            e.Property(x => x.FromStatus).HasMaxLength(50);
            e.Property(x => x.HoldReason).HasMaxLength(500);
            e.HasOne(x => x.WorkItem)
             .WithMany(x => x.StatusHistories)
             .HasForeignKey(x => x.WorkItemId)
             .OnDelete(DeleteBehavior.ClientNoAction);
        });

        // TimeInStatusRecord
        modelBuilder.Entity<TimeInStatusRecord>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Status).HasMaxLength(50).IsRequired();
            e.HasIndex(x => new { x.WorkItemId, x.Status });
            e.HasOne(x => x.WorkItem)
             .WithMany(x => x.TimeInStatusRecords)
             .HasForeignKey(x => x.WorkItemId)
             .OnDelete(DeleteBehavior.ClientNoAction);
        });

        // Settings — singleton row
        modelBuilder.Entity<Settings>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasData(new Settings { Id = 1, HoldThresholdDays = 14, DefaultExpectedCadenceDays = 7 });
        });
    }
}
