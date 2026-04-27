namespace StarLog.Api.DTOs.Dashboard;

public class WeeklyTrendDto
{
    public DateOnly WeekStartDate { get; set; }
    public decimal TotalHours { get; set; }
    public string Status { get; set; } = string.Empty;
}
