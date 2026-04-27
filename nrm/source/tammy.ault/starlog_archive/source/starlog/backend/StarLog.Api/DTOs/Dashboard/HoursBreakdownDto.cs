namespace StarLog.Api.DTOs.Dashboard;

public class HoursBreakdownDto
{
    public string Name { get; set; } = string.Empty;
    public decimal Hours { get; set; }
    public decimal Percentage { get; set; }
}
