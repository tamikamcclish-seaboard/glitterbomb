namespace StarLog.Api.DTOs.Settings;

public class UpdateEmailSettingsDto
{
    public bool ReminderEnabled { get; set; }
    public string ReminderSchedule { get; set; } = string.Empty;
    public string ReminderDayOfWeek { get; set; } = string.Empty;
    public string ReminderTime { get; set; } = string.Empty;
    public string ResourceEmailTemplate { get; set; } = string.Empty;
    public string ManagerEmailTemplate { get; set; } = string.Empty;
}
