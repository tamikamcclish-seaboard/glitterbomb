using GuymonVisitorApi.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace GuymonVisitorApi.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Visitor> Visitors => Set<Visitor>();
    public DbSet<Contact> Contacts => Set<Contact>();
    public DbSet<Purpose> Purposes => Set<Purpose>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Visitor configuration
        modelBuilder.Entity<Visitor>(e =>
        {
            e.Property(v => v.FirstName).HasMaxLength(100).IsRequired();
            e.Property(v => v.LastName).HasMaxLength(100).IsRequired();
            e.Property(v => v.Company).HasMaxLength(200).IsRequired();
            e.Property(v => v.NotificationStatus).HasMaxLength(20).HasDefaultValue("Pending");
            e.Property(v => v.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            e.HasIndex(v => v.SignInDate).HasDatabaseName("IX_Visitors_SignInDate");
            e.HasIndex(v => v.HostContactId).HasDatabaseName("IX_Visitors_HostContactId");
            e.HasOne(v => v.Purpose).WithMany().HasForeignKey(v => v.PurposeId);
            e.HasOne(v => v.HostContact).WithMany().HasForeignKey(v => v.HostContactId);
        });

        // Contact configuration
        modelBuilder.Entity<Contact>(e =>
        {
            e.Property(c => c.FullName).HasMaxLength(200).IsRequired();
            e.Property(c => c.Email).HasMaxLength(254).IsRequired();
            e.Property(c => c.Phone).HasMaxLength(20).IsRequired();
            e.Property(c => c.Department).HasMaxLength(100);
            e.Property(c => c.IsActive).HasDefaultValue(true);
            e.Property(c => c.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            e.Property(c => c.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            e.HasIndex(c => c.IsActive).HasDatabaseName("IX_Contacts_IsActive");
            e.HasIndex(c => c.Email).IsUnique().HasDatabaseName("UQ_Contacts_Email");
        });

        // Purpose configuration
        modelBuilder.Entity<Purpose>(e =>
        {
            e.Property(p => p.Name).HasMaxLength(50).IsRequired();
            e.HasIndex(p => p.Name).IsUnique();
        });

        // Seed data — Purposes
        modelBuilder.Entity<Purpose>().HasData(
            new Purpose { Id = 1, Name = "Meeting" },
            new Purpose { Id = 2, Name = "Delivery" },
            new Purpose { Id = 3, Name = "Contractor" },
            new Purpose { Id = 4, Name = "Audit / Inspection" },
            new Purpose { Id = 5, Name = "Tour" },
            new Purpose { Id = 6, Name = "Other" }
        );

        // Seed data — Contacts (matching PROTOTYPE.md sample data)
        modelBuilder.Entity<Contact>().HasData(
            new Contact { Id = 1, FullName = "Sarah Martinez", Email = "s.martinez@seaboardfoods.com", Phone = "580-555-0101", Department = "Operations", IsActive = true, CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc), UpdatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new Contact { Id = 2, FullName = "Michael Chen", Email = "m.chen@seaboardfoods.com", Phone = "580-555-0102", Department = "Maintenance", IsActive = true, CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc), UpdatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new Contact { Id = 3, FullName = "Teresa Wilson", Email = "t.wilson@seaboardfoods.com", Phone = "580-555-0103", Department = "QA", IsActive = true, CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc), UpdatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new Contact { Id = 4, FullName = "Brian Adams", Email = "b.adams@seaboardfoods.com", Phone = "580-555-0104", Department = "HR", IsActive = false, CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc), UpdatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) }
        );
    }
}
