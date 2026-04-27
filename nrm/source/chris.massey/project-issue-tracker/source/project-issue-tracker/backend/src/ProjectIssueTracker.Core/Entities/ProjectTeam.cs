namespace ProjectIssueTracker.Core.Entities;

public class ProjectTeam
{
    public int ProjectId { get; set; }
    public int TeamId { get; set; }
    public string AssignedByUpn { get; set; } = string.Empty;
    public DateTime AssignedDate { get; set; }

    // Navigation
    public Project Project { get; set; } = null!;
    public Team Team { get; set; } = null!;
}
