namespace StarLog.Api.DTOs.Settings;

public class UpdateSystemSettingsDto
{
    public decimal StandardWorkWeekHours { get; set; }
    public decimal OverThresholdHours { get; set; }
    public int DataRetentionMonths { get; set; }
}
