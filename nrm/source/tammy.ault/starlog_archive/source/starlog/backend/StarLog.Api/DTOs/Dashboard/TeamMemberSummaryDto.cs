namespace StarLog.Api.DTOs.Dashboard;

public class TeamMemberSummaryDto
{
    public int UserId { get; set; }
    public string DisplayName { get; set; } = string.Empty;
    public string ResourceType { get; set; } = string.Empty;
    public decimal TotalHours { get; set; }
    public string Status { get; set; } = string.Empty;
    public bool IsOverThreshold { get; set; }
    public bool HasSubmitted { get; set; }
}
