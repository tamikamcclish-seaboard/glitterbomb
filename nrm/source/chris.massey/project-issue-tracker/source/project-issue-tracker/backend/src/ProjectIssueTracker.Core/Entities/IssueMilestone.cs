namespace ProjectIssueTracker.Core.Entities;

public class IssueMilestone
{
    public int IssueId { get; set; }
    public int MilestoneId { get; set; }
    public string LinkedByUpn { get; set; } = string.Empty;
    public DateTime LinkedDate { get; set; }

    // Navigation
    public Issue Issue { get; set; } = null!;
    public Milestone Milestone { get; set; } = null!;
}
