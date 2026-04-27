using StarLog.Api.DTOs.Settings;
using StarLog.Api.Repositories;

namespace StarLog.Api.Services;

public class SettingsService : ISettingsService
{
    private readonly ISettingsRepository _settingsRepository;

    public SettingsService(ISettingsRepository settingsRepository)
    {
        _settingsRepository = settingsRepository;
    }

    public async Task<SystemSettingsDto> GetSystemSettingsAsync()
    {
        var standardHours = await GetSettingValueAsync("StandardWorkWeekHours", "40");
        var overThreshold = await GetSettingValueAsync("OverTimeThresholdHours", "45");
        var retentionYears = await GetSettingValueAsync("DataRetentionYears", "3");

        return new SystemSettingsDto
        {
            StandardWorkWeekHours = decimal.Parse(standardHours),
            OverThresholdHours = decimal.Parse(overThreshold),
            DataRetentionMonths = int.Parse(retentionYears) * 12
        };
    }

    public async Task<SystemSettingsDto> UpdateSystemSettingsAsync(UpdateSystemSettingsDto dto)
    {
        await _settingsRepository.UpsertSettingAsync("StandardWorkWeekHours", dto.StandardWorkWeekHours.ToString());
        await _settingsRepository.UpsertSettingAsync("OverTimeThresholdHours", dto.OverThresholdHours.ToString());

        // Convert months back to years for storage
        var retentionYears = Math.Max(1, dto.DataRetentionMonths / 12);
        await _settingsRepository.UpsertSettingAsync("DataRetentionYears", retentionYears.ToString());

        return await GetSystemSettingsAsync();
    }

    public async Task<EmailSettingsDto> GetEmailSettingsAsync()
    {
        var enabled = await GetSettingValueAsync("EmailReminderEnabled", "true");
        var cron = await GetSettingValueAsync("EmailReminderCron", "0 0 18 * * 1");
        var dayOfWeek = await GetSettingValueAsync("EmailReminderDayOfWeek", "Monday");
        var time = await GetSettingValueAsync("EmailReminderTime", "18:00");
        var resourceTemplate = await GetSettingValueAsync("EmailReminderTemplatePath", "Hi {ResourceName},\n\nTime sheet overdue. Please complete any un-submitted time-sheets for previous week by End-of-Day.");
        var managerTemplate = await GetSettingValueAsync("ManagerEmailTemplatePath", "Hi {ResourceName},\n\nThe following direct reports have not submitted time for {WeekLabel} ({DateRange}).\n\nPlease follow up with your team.");

        return new EmailSettingsDto
        {
            ReminderEnabled = bool.Parse(enabled),
            ReminderSchedule = cron,
            ReminderDayOfWeek = dayOfWeek,
            ReminderTime = time,
            ResourceEmailTemplate = resourceTemplate,
            ManagerEmailTemplate = managerTemplate
        };
    }

    public async Task<EmailSettingsDto> UpdateEmailSettingsAsync(UpdateEmailSettingsDto dto)
    {
        await _settingsRepository.UpsertSettingAsync("EmailReminderEnabled", dto.ReminderEnabled.ToString().ToLowerInvariant());
        await _settingsRepository.UpsertSettingAsync("EmailReminderCron", dto.ReminderSchedule);
        await _settingsRepository.UpsertSettingAsync("EmailReminderDayOfWeek", dto.ReminderDayOfWeek);
        await _settingsRepository.UpsertSettingAsync("EmailReminderTime", dto.ReminderTime);
        await _settingsRepository.UpsertSettingAsync("EmailReminderTemplatePath", dto.ResourceEmailTemplate);
        await _settingsRepository.UpsertSettingAsync("ManagerEmailTemplatePath", dto.ManagerEmailTemplate);

        return await GetEmailSettingsAsync();
    }

    private async Task<string> GetSettingValueAsync(string key, string defaultValue)
    {
        var setting = await _settingsRepository.GetSettingAsync(key);
        return setting?.Value ?? defaultValue;
    }
}
