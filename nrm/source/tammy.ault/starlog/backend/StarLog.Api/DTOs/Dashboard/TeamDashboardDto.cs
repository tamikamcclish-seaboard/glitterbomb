namespace StarLog.Api.DTOs.Dashboard;

public class TeamDashboardDto
{
    public DateOnly WeekStartDate { get; set; }
    public int TotalMembers { get; set; }
    public int SubmittedCount { get; set; }
    public int MissingCount { get; set; }
    public int ApprovedCount { get; set; }
    public List<TeamMemberSummaryDto> Members { get; set; } = new();
}
