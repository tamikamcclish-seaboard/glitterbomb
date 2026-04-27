using FluentAssertions;
using NSubstitute;
using NSubstitute.ReturnsExtensions;
using StarLog.Api.DTOs.Settings;
using StarLog.Api.Models;
using StarLog.Api.Repositories;
using StarLog.Api.Services;
using Xunit;

namespace StarLog.Api.Tests.Services;

public class SettingsServiceTests
{
    private readonly ISettingsRepository _settingsRepo;
    private readonly SettingsService _sut;

    public SettingsServiceTests()
    {
        _settingsRepo = Substitute.For<ISettingsRepository>();
        _sut = new SettingsService(_settingsRepo);
    }

    // ══════════════════════════════════════════════════
    //  GetSystemSettingsAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task GetSystemSettingsAsync_ReturnsCorrectTypedValues()
    {
        // Arrange
        _settingsRepo.GetSettingAsync("StandardWorkWeekHours")
            .Returns(new SystemSetting { Key = "StandardWorkWeekHours", Value = "37.5" });
        _settingsRepo.GetSettingAsync("OverTimeThresholdHours")
            .Returns(new SystemSetting { Key = "OverTimeThresholdHours", Value = "42" });
        _settingsRepo.GetSettingAsync("DataRetentionYears")
            .Returns(new SystemSetting { Key = "DataRetentionYears", Value = "5" });

        // Act
        var result = await _sut.GetSystemSettingsAsync();

        // Assert
        result.StandardWorkWeekHours.Should().Be(37.5m);
        result.OverThresholdHours.Should().Be(42m);
        result.DataRetentionMonths.Should().Be(60); // 5 years * 12
    }

    [Fact]
    public async Task GetSystemSettingsAsync_ReturnsDefaults_WhenKeysDoNotExist()
    {
        // Arrange — all keys return null
        _settingsRepo.GetSettingAsync(Arg.Any<string>()).ReturnsNull();

        // Act
        var result = await _sut.GetSystemSettingsAsync();

        // Assert — defaults: 40h, 45h, 3 years = 36 months
        result.StandardWorkWeekHours.Should().Be(40m);
        result.OverThresholdHours.Should().Be(45m);
        result.DataRetentionMonths.Should().Be(36);
    }

    // ══════════════════════════════════════════════════
    //  UpdateSystemSettingsAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task UpdateSystemSettingsAsync_UpsertsAllSettingsKeys()
    {
        // Arrange
        var dto = new UpdateSystemSettingsDto
        {
            StandardWorkWeekHours = 38m,
            OverThresholdHours = 44m,
            DataRetentionMonths = 24
        };

        // After upserts, GetSystemSettingsAsync is called — set return values
        _settingsRepo.GetSettingAsync("StandardWorkWeekHours")
            .Returns(new SystemSetting { Key = "StandardWorkWeekHours", Value = "38" });
        _settingsRepo.GetSettingAsync("OverTimeThresholdHours")
            .Returns(new SystemSetting { Key = "OverTimeThresholdHours", Value = "44" });
        _settingsRepo.GetSettingAsync("DataRetentionYears")
            .Returns(new SystemSetting { Key = "DataRetentionYears", Value = "2" });

        // Act
        var result = await _sut.UpdateSystemSettingsAsync(dto);

        // Assert — verify each upsert was called with correct key/value
        await _settingsRepo.Received(1).UpsertSettingAsync("StandardWorkWeekHours", "38");
        await _settingsRepo.Received(1).UpsertSettingAsync("OverTimeThresholdHours", "44");
        await _settingsRepo.Received(1).UpsertSettingAsync("DataRetentionYears", "2"); // 24 months / 12 = 2 years
        result.StandardWorkWeekHours.Should().Be(38m);
    }

    // ══════════════════════════════════════════════════
    //  GetEmailSettingsAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task GetEmailSettingsAsync_ReturnsCorrectEmailConfig()
    {
        // Arrange
        _settingsRepo.GetSettingAsync("EmailReminderEnabled")
            .Returns(new SystemSetting { Key = "EmailReminderEnabled", Value = "false" });
        _settingsRepo.GetSettingAsync("EmailReminderCron")
            .Returns(new SystemSetting { Key = "EmailReminderCron", Value = "0 0 9 * * 5" });
        _settingsRepo.GetSettingAsync("EmailReminderDayOfWeek")
            .Returns(new SystemSetting { Key = "EmailReminderDayOfWeek", Value = "Friday" });
        _settingsRepo.GetSettingAsync("EmailReminderTime")
            .Returns(new SystemSetting { Key = "EmailReminderTime", Value = "09:00" });
        _settingsRepo.GetSettingAsync("EmailReminderTemplatePath")
            .Returns(new SystemSetting { Key = "EmailReminderTemplatePath", Value = "templates/custom-reminder" });
        _settingsRepo.GetSettingAsync("ManagerEmailTemplatePath")
            .Returns(new SystemSetting { Key = "ManagerEmailTemplatePath", Value = "templates/custom-manager" });

        // Act
        var result = await _sut.GetEmailSettingsAsync();

        // Assert
        result.ReminderEnabled.Should().BeFalse();
        result.ReminderSchedule.Should().Be("0 0 9 * * 5");
        result.ReminderDayOfWeek.Should().Be("Friday");
        result.ReminderTime.Should().Be("09:00");
        result.ResourceEmailTemplate.Should().Be("templates/custom-reminder");
        result.ManagerEmailTemplate.Should().Be("templates/custom-manager");
    }

    // ══════════════════════════════════════════════════
    //  UpdateEmailSettingsAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task UpdateEmailSettingsAsync_UpsertsEmailSettings()
    {
        // Arrange
        var dto = new UpdateEmailSettingsDto
        {
            ReminderEnabled = false,
            ReminderSchedule = "0 0 8 * * 1",
            ReminderDayOfWeek = "Monday",
            ReminderTime = "08:00",
            ResourceEmailTemplate = "templates/new-reminder",
            ManagerEmailTemplate = "templates/new-manager"
        };

        // After upserts, GetEmailSettingsAsync is called
        _settingsRepo.GetSettingAsync("EmailReminderEnabled")
            .Returns(new SystemSetting { Key = "EmailReminderEnabled", Value = "false" });
        _settingsRepo.GetSettingAsync("EmailReminderCron")
            .Returns(new SystemSetting { Key = "EmailReminderCron", Value = "0 0 8 * * 1" });
        _settingsRepo.GetSettingAsync("EmailReminderDayOfWeek")
            .Returns(new SystemSetting { Key = "EmailReminderDayOfWeek", Value = "Monday" });
        _settingsRepo.GetSettingAsync("EmailReminderTime")
            .Returns(new SystemSetting { Key = "EmailReminderTime", Value = "08:00" });
        _settingsRepo.GetSettingAsync("EmailReminderTemplatePath")
            .Returns(new SystemSetting { Key = "EmailReminderTemplatePath", Value = "templates/new-reminder" });
        _settingsRepo.GetSettingAsync("ManagerEmailTemplatePath")
            .Returns(new SystemSetting { Key = "ManagerEmailTemplatePath", Value = "templates/new-manager" });

        // Act
        var result = await _sut.UpdateEmailSettingsAsync(dto);

        // Assert — verify each upsert was called
        await _settingsRepo.Received(1).UpsertSettingAsync("EmailReminderEnabled", "false");
        await _settingsRepo.Received(1).UpsertSettingAsync("EmailReminderCron", "0 0 8 * * 1");
        await _settingsRepo.Received(1).UpsertSettingAsync("EmailReminderDayOfWeek", "Monday");
        await _settingsRepo.Received(1).UpsertSettingAsync("EmailReminderTime", "08:00");
        await _settingsRepo.Received(1).UpsertSettingAsync("EmailReminderTemplatePath", "templates/new-reminder");
        await _settingsRepo.Received(1).UpsertSettingAsync("ManagerEmailTemplatePath", "templates/new-manager");
        result.ReminderEnabled.Should().BeFalse();
    }
}
