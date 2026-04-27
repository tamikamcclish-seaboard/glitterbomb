using Award.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Award.Api.Data;

public class AwardDbContext : DbContext
{
    public AwardDbContext(DbContextOptions<AwardDbContext> options) : base(options) { }

    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<RecognitionEvent> RecognitionEvents => Set<RecognitionEvent>();
    public DbSet<RewardTransaction> RewardTransactions => Set<RewardTransaction>();
    public DbSet<PayrollExport> PayrollExports => Set<PayrollExport>();
    public DbSet<PayrollExportLine> PayrollExportLines => Set<PayrollExportLine>();
    public DbSet<BudgetAllocation> BudgetAllocations => Set<BudgetAllocation>();
    public DbSet<RewardSchedule> RewardSchedules => Set<RewardSchedule>();
    public DbSet<RecognitionRule> RecognitionRules => Set<RecognitionRule>();
    public DbSet<PhysicalCardQueue> PhysicalCardQueue => Set<PhysicalCardQueue>();
    public DbSet<IntegrationLog> IntegrationLogs => Set<IntegrationLog>();
    public DbSet<EmailLog> EmailLogs => Set<EmailLog>();
    public DbSet<SystemSetting> SystemSettings => Set<SystemSetting>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Employee
        modelBuilder.Entity<Employee>(e =>
        {
            e.HasIndex(x => x.AdpEmployeeId).IsUnique();
            e.HasIndex(x => x.FileNumber).IsUnique();
            e.HasIndex(x => x.EntraObjectId).IsUnique().HasFilter("[EntraObjectId] IS NOT NULL");
            e.HasIndex(x => x.CostCenter);
            e.HasIndex(x => x.IsActive);

            e.HasOne(x => x.Manager)
                .WithMany(x => x.DirectReports)
                .HasForeignKey(x => x.ManagerId)
                .OnDelete(DeleteBehavior.Restrict);

            e.Property(x => x.FirstName).HasMaxLength(200);
            e.Property(x => x.LastName).HasMaxLength(200);
            e.Property(x => x.Email).HasMaxLength(500);
            e.Property(x => x.AdpEmployeeId).HasMaxLength(100);
            e.Property(x => x.FileNumber).HasMaxLength(100);
            e.Property(x => x.CostCenter).HasMaxLength(100);
            e.Property(x => x.PayGroup).HasMaxLength(100);
            e.Property(x => x.EntraObjectId).HasMaxLength(200);
        });

        // RecognitionEvent
        modelBuilder.Entity<RecognitionEvent>(e =>
        {
            e.HasIndex(x => new { x.EmployeeId, x.EventType, x.EventDate }).IsUnique();
            e.HasIndex(x => x.EventDate);
            e.HasIndex(x => x.DeliveryStatus);

            e.Property(x => x.EventType).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.DeliveryMethod).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.DeliveryStatus).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.RewardAmount).HasPrecision(18, 2);

            e.HasOne(x => x.Employee)
                .WithMany(x => x.RecognitionEvents)
                .HasForeignKey(x => x.EmployeeId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // RewardTransaction
        modelBuilder.Entity<RewardTransaction>(e =>
        {
            e.HasIndex(x => x.RedemptionToken).IsUnique();
            e.HasIndex(x => x.Status);
            e.HasIndex(x => x.EmployeeId);

            e.Property(x => x.MonetaryAmount).HasPrecision(18, 2);
            e.Property(x => x.GiftType).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.EmployeeName).HasMaxLength(400);
            e.Property(x => x.AdpEmployeeId).HasMaxLength(100);
            e.Property(x => x.FileNumber).HasMaxLength(100);
            e.Property(x => x.CostCenter).HasMaxLength(100);
            e.Property(x => x.PayGroup).HasMaxLength(100);
            e.Property(x => x.GiftDetails).HasMaxLength(1000);
            e.Property(x => x.RedemptionToken).HasMaxLength(500);

            e.HasOne(x => x.RecognitionEvent)
                .WithOne(x => x.RewardTransaction)
                .HasForeignKey<RewardTransaction>(x => x.RecognitionEventId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(x => x.Employee)
                .WithMany(x => x.RewardTransactions)
                .HasForeignKey(x => x.EmployeeId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // PayrollExport
        modelBuilder.Entity<PayrollExport>(e =>
        {
            e.Property(x => x.TargetSystem).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.ExportMethod).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.TotalAmount).HasPrecision(18, 2);
            e.Property(x => x.FilePath).HasMaxLength(1000);
            e.Property(x => x.ErrorMessage).HasMaxLength(4000);
        });

        // PayrollExportLine
        modelBuilder.Entity<PayrollExportLine>(e =>
        {
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.ErrorMessage).HasMaxLength(4000);

            e.HasOne(x => x.PayrollExport)
                .WithMany(x => x.Lines)
                .HasForeignKey(x => x.PayrollExportId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(x => x.RewardTransaction)
                .WithMany(x => x.PayrollExportLines)
                .HasForeignKey(x => x.RewardTransactionId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // BudgetAllocation
        modelBuilder.Entity<BudgetAllocation>(e =>
        {
            e.HasIndex(x => new { x.CostCenter, x.FiscalYear }).IsUnique();
            e.Property(x => x.CostCenter).HasMaxLength(100);
            e.Property(x => x.AnnualBudget).HasPrecision(18, 2);
            e.Property(x => x.SpentToDate).HasPrecision(18, 2);
        });

        // RewardSchedule
        modelBuilder.Entity<RewardSchedule>(e =>
        {
            e.HasIndex(x => x.MilestoneYear).IsUnique();
            e.Property(x => x.RewardAmount).HasPrecision(18, 2);
        });

        // RecognitionRule
        modelBuilder.Entity<RecognitionRule>(e =>
        {
            e.HasIndex(x => x.EventType).IsUnique();
            e.Property(x => x.EventType).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.EmailTemplateSubject).HasMaxLength(500);
            e.Property(x => x.EmailTemplateBody).HasMaxLength(4000);
            e.Property(x => x.CardTemplateMessage).HasMaxLength(4000);
        });

        // PhysicalCardQueue
        modelBuilder.Entity<PhysicalCardQueue>(e =>
        {
            e.HasIndex(x => x.CardStatus);
            e.Property(x => x.CardStatus).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.PdfPath).HasMaxLength(1000);

            e.HasOne(x => x.RecognitionEvent)
                .WithOne(x => x.PhysicalCard)
                .HasForeignKey<PhysicalCardQueue>(x => x.RecognitionEventId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(x => x.Employee)
                .WithMany(x => x.PhysicalCards)
                .HasForeignKey(x => x.EmployeeId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // IntegrationLog
        modelBuilder.Entity<IntegrationLog>(e =>
        {
            e.HasIndex(x => x.IntegrationType);
            e.HasIndex(x => x.StartedAt);
            e.Property(x => x.IntegrationType).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.Direction).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.ErrorMessage).HasMaxLength(4000);
            e.Property(x => x.Details).HasMaxLength(8000);
        });

        // EmailLog
        modelBuilder.Entity<EmailLog>(e =>
        {
            e.HasIndex(x => x.RecognitionEventId);
            e.Property(x => x.RecipientEmail).HasMaxLength(500);
            e.Property(x => x.RecipientType).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.EmailType).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.Subject).HasMaxLength(500);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(50);
            e.Property(x => x.ErrorMessage).HasMaxLength(4000);

            e.HasOne(x => x.RecognitionEvent)
                .WithMany(x => x.EmailLogs)
                .HasForeignKey(x => x.RecognitionEventId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // SystemSetting
        modelBuilder.Entity<SystemSetting>(e =>
        {
            e.HasIndex(x => x.Key).IsUnique();
            e.Property(x => x.Key).HasMaxLength(200);
            e.Property(x => x.Value).HasMaxLength(4000);
            e.Property(x => x.Description).HasMaxLength(1000);
            e.Property(x => x.UpdatedBy).HasMaxLength(200);
        });

        // Seed data: Recognition Rules
        modelBuilder.Entity<RecognitionRule>().HasData(
            new RecognitionRule { Id = 1, EventType = EventType.Birthday, IsEnabled = true, EmailTemplateSubject = "Happy Birthday, {EmployeeName}!", EmailTemplateBody = "Wishing you a wonderful birthday! The Seaboard Foods family celebrates you today.", CardTemplateMessage = "Happy Birthday! The Seaboard Foods family celebrates you today.", ManagerNotifyDaysBefore = 7 },
            new RecognitionRule { Id = 2, EventType = EventType.ServiceAnniversary, IsEnabled = true, EmailTemplateSubject = "Happy Work Anniversary, {EmployeeName}!", EmailTemplateBody = "Congratulations on {YearsOfService} year(s) at Seaboard Foods! Thank you for your dedication.", CardTemplateMessage = "Congratulations on {YearsOfService} year(s) at Seaboard Foods! Thank you for your dedication.", ManagerNotifyDaysBefore = 7 },
            new RecognitionRule { Id = 3, EventType = EventType.MilestoneAnniversary, IsEnabled = true, EmailTemplateSubject = "Milestone Anniversary — {YearsOfService} Years, {EmployeeName}!", EmailTemplateBody = "Congratulations on reaching {YearsOfService} years at Seaboard Foods! You have earned a ${RewardAmount} reward. Use the link below to select your reward.", CardTemplateMessage = "Congratulations on {YearsOfService} years! You have earned a ${RewardAmount} reward. Scan the QR code to claim your reward.", ManagerNotifyDaysBefore = 7 },
            new RecognitionRule { Id = 4, EventType = EventType.FirstDay, IsEnabled = true, EmailTemplateSubject = "Welcome to Seaboard Foods, {EmployeeName}!", EmailTemplateBody = "Welcome to the Seaboard Foods family! We're glad you're here.", CardTemplateMessage = "Welcome to the Seaboard Foods family! We're glad you're here.", ManagerNotifyDaysBefore = 7 }
        );

        // Seed data: Reward Schedule (every 5 years)
        modelBuilder.Entity<RewardSchedule>().HasData(
            new RewardSchedule { Id = 1, MilestoneYear = 5, RewardAmount = 50m },
            new RewardSchedule { Id = 2, MilestoneYear = 10, RewardAmount = 100m },
            new RewardSchedule { Id = 3, MilestoneYear = 15, RewardAmount = 150m },
            new RewardSchedule { Id = 4, MilestoneYear = 20, RewardAmount = 250m },
            new RewardSchedule { Id = 5, MilestoneYear = 25, RewardAmount = 350m },
            new RewardSchedule { Id = 6, MilestoneYear = 30, RewardAmount = 500m },
            new RewardSchedule { Id = 7, MilestoneYear = 35, RewardAmount = 600m },
            new RewardSchedule { Id = 8, MilestoneYear = 40, RewardAmount = 750m }
        );

        // Seed data: Budget Allocations (current fiscal year)
        modelBuilder.Entity<BudgetAllocation>().HasData(
            new BudgetAllocation { Id = 1, CostCenter = "Animal Ops", FiscalYear = 2026, AnnualBudget = 31500m },
            new BudgetAllocation { Id = 2, CostCenter = "Plant Ops", FiscalYear = 2026, AnnualBudget = 31500m },
            new BudgetAllocation { Id = 3, CostCenter = "KC", FiscalYear = 2026, AnnualBudget = 7000m }
        );

        // Seed data: System Settings
        modelBuilder.Entity<SystemSetting>().HasData(
            new SystemSetting { Id = 1, Key = "DataRetentionYears", Value = "7", Description = "Number of years to retain reward transaction data for tax compliance" },
            new SystemSetting { Id = 2, Key = "TokenExpiryDays", Value = "30", Description = "Number of days a reward redemption token remains valid" },
            new SystemSetting { Id = 3, Key = "ManagerNotifyDaysBefore", Value = "7", Description = "Default number of days before an event to notify the manager" }
        );
    }
}
