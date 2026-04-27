using ProjectIssueTracker.Core.Enums;

namespace ProjectIssueTracker.Core.Entities;

public class Milestone
{
    public int Id { get; set; }
    public int ProjectId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime TargetDate { get; set; }
    public MilestoneStatus Status { get; set; } = MilestoneStatus.OnTrack;
    public int? PredecessorMilestoneId { get; set; }
    public string CreatedByUpn { get; set; } = string.Empty;
    public DateTime CreatedDate { get; set; }

    // Navigation
    public Project Project { get; set; } = null!;
    public Milestone? PredecessorMilestone { get; set; }
    public ICollection<IssueMilestone> IssueMilestones { get; set; } = [];
}
