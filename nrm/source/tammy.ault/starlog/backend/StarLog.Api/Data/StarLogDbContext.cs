using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using StarLog.Api.Models;

namespace StarLog.Api.Data;

public class StarLogDbContext : DbContext
{
    public StarLogDbContext(DbContextOptions<StarLogDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();
    public DbSet<TimeEntry> TimeEntries => Set<TimeEntry>();
    public DbSet<TimeEntryLine> TimeEntryLines => Set<TimeEntryLine>();
    public DbSet<UserTaskPreference> UserTaskPreferences => Set<UserTaskPreference>();
    public DbSet<EmailLog> EmailLogs => Set<EmailLog>();
    public DbSet<SystemSetting> SystemSettings => Set<SystemSetting>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(StarLogDbContext).Assembly);

        // SQLite compatibility: override SQL Server-specific configurations
        if (Database.ProviderName == "Microsoft.EntityFrameworkCore.Sqlite")
        {
            // SQLite doesn't support computed columns — make TotalHours a regular column
            modelBuilder.Entity<TimeEntry>(entity =>
            {
                entity.Property(te => te.TotalHours)
                    .HasColumnType("REAL")
                    .ValueGeneratedNever();
            });

            // Remove all datetime2 and decimal column type specifications
            foreach (var entityType in modelBuilder.Model.GetEntityTypes())
            {
                foreach (var property in entityType.GetProperties())
                {
                    var columnType = property.GetColumnType();
                    if (columnType == "datetime2")
                    {
                        property.SetColumnType(null);
                    }
                    else if (columnType != null && columnType.StartsWith("decimal"))
                    {
                        property.SetColumnType("REAL");
                    }
                    // SQLite needs INTEGER (not int) for autoincrement PKs
                    else if (columnType == "int")
                    {
                        property.SetColumnType(null);
                    }
                }
            }
        }

        SeedData.Apply(modelBuilder);
    }

    public override int SaveChanges()
    {
        SetAuditTimestamps();
        return base.SaveChanges();
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        SetAuditTimestamps();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        SetAuditTimestamps();
        return base.SaveChangesAsync(cancellationToken);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        SetAuditTimestamps();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    private void SetAuditTimestamps()
    {
        var now = DateTime.UtcNow;

        foreach (var entry in ChangeTracker.Entries())
        {
            if (entry.State == EntityState.Added)
            {
                if (entry.Properties.Any(p => p.Metadata.Name == nameof(User.CreatedAt)))
                    entry.Property(nameof(User.CreatedAt)).CurrentValue = now;
                if (entry.Properties.Any(p => p.Metadata.Name == nameof(User.UpdatedAt)))
                    entry.Property(nameof(User.UpdatedAt)).CurrentValue = now;
            }
            else if (entry.State == EntityState.Modified)
            {
                if (entry.Properties.Any(p => p.Metadata.Name == nameof(User.UpdatedAt)))
                    entry.Property(nameof(User.UpdatedAt)).CurrentValue = now;
            }
        }
    }
}
