namespace StarLog.Api.DTOs.Reports;

public class ByProjectReportRow
{
    public string? ProjectName { get; set; }
    public string ResourceName { get; set; } = string.Empty;
    public string TaskName { get; set; } = string.Empty;
    public DateOnly WeekStartDate { get; set; }
    public decimal TotalHours { get; set; }
    public string ResourceType { get; set; } = string.Empty;
    public decimal? AllocatedHours { get; set; }
    public decimal ActualHours { get; set; }
    public decimal? RemainingHours { get; set; }
}
