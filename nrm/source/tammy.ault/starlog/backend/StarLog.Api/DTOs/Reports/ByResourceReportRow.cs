namespace StarLog.Api.DTOs.Reports;

public class ByResourceReportRow
{
    public string ResourceName { get; set; } = string.Empty;
    public string ResourceType { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string? ManagerName { get; set; }
    public DateOnly WeekStartDate { get; set; }
    public string? ProjectName { get; set; }
    public string TaskName { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public decimal TotalHours { get; set; }
    public string Status { get; set; } = string.Empty;
    public bool IsOverThreshold { get; set; }
    public decimal? AllocatedHours { get; set; }
    public decimal ActualHours { get; set; }
    public decimal? RemainingHours { get; set; }
}
