namespace WorkCockpit.Api.Models;

public class Settings
{
    public int Id { get; set; } = 1;
    public int HoldThresholdDays { get; set; } = 14;
    public int DefaultExpectedCadenceDays { get; set; } = 7;
}
