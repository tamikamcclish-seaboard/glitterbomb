using Microsoft.EntityFrameworkCore;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;

namespace StarLog.Api.Data;

public static class SeedData
{
    public static void Apply(ModelBuilder modelBuilder)
    {
        SeedNonProjectTaskCategories(modelBuilder);
        SeedSystemSettings(modelBuilder);
    }

    private static void SeedNonProjectTaskCategories(ModelBuilder modelBuilder)
    {
        var now = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        modelBuilder.Entity<TaskItem>().HasData(
            new TaskItem { Id = 1, Name = "PTO (EMPL)", Category = TaskCategory.PTO, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new TaskItem { Id = 2, Name = "INC", Category = TaskCategory.INC, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new TaskItem { Id = 3, Name = "SR", Category = TaskCategory.SR, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new TaskItem { Id = 4, Name = "ME", Category = TaskCategory.ME, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new TaskItem { Id = 5, Name = "Audit/SOX", Category = TaskCategory.AuditSOX, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new TaskItem { Id = 6, Name = "Training/Conference", Category = TaskCategory.TrainingConference, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new TaskItem { Id = 7, Name = "AI/Automation", Category = TaskCategory.AIAutomation, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new TaskItem { Id = 8, Name = "Business Vertical Research", Category = TaskCategory.BusinessVerticalResearch, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new TaskItem { Id = 9, Name = "Other", Category = TaskCategory.Other, IsActive = true, CreatedAt = now, UpdatedAt = now }
        );
    }

    private static void SeedSystemSettings(ModelBuilder modelBuilder)
    {
        var now = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        modelBuilder.Entity<SystemSetting>().HasData(
            new SystemSetting { Id = 1, Key = "StandardWorkWeekHours", Value = "40", UpdatedAt = now },
            new SystemSetting { Id = 2, Key = "OverTimeThresholdHours", Value = "45", UpdatedAt = now },
            new SystemSetting { Id = 3, Key = "EmailReminderEnabled", Value = "true", UpdatedAt = now },
            new SystemSetting { Id = 4, Key = "EmailReminderCron", Value = "0 0 18 * * 1", UpdatedAt = now },
            new SystemSetting { Id = 5, Key = "EmailReminderTemplatePath", Value = "Hi {ResourceName},\n\nTime sheet overdue. Please complete any un-submitted time-sheets for previous week by End-of-Day.", UpdatedAt = now },
            new SystemSetting { Id = 6, Key = "DataRetentionYears", Value = "3", UpdatedAt = now }
        );
    }
}
