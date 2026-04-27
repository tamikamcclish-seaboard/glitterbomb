namespace StarLog.Api.DTOs.Dashboard;

public class PersonalDashboardDto
{
    public decimal CurrentWeekHours { get; set; }
    public decimal StandardHours { get; set; } = 40;
    public bool IsOverThreshold { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateOnly WeekStartDate { get; set; }
    public List<HoursBreakdownDto> BreakdownByProject { get; set; } = new();
    public List<HoursBreakdownDto> BreakdownByCategory { get; set; } = new();
    public List<WeeklyTrendDto> MonthlyTrend { get; set; } = new();
}
