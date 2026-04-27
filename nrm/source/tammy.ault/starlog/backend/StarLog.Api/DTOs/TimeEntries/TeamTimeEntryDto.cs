namespace StarLog.Api.DTOs.TimeEntries;

public class TeamTimeEntryDto
{
    public int? TimeEntryId { get; set; }
    public int UserId { get; set; }
    public string DisplayName { get; set; } = string.Empty;
    public string ResourceType { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string ManagerName { get; set; } = string.Empty;
    public DateOnly WeekStartDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal TotalHours { get; set; }
    public bool IsOverThreshold { get; set; }
    public bool HasSubmitted { get; set; }
}
