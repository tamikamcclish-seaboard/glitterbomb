using ProjectIssueTracker.Core.Enums;

namespace ProjectIssueTracker.Core.Entities;

public class Project
{
    public int Id { get; set; }
    public string ProjectCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public ProjectStatus Status { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? TargetEndDate { get; set; }
    public string? ProjectManagerUpn { get; set; }
    public string CreatedByUpn { get; set; } = string.Empty;
    public DateTime CreatedDate { get; set; }

    // Navigation
    public ICollection<ProjectTeam> ProjectTeams { get; set; } = [];
    public ICollection<ProjectMember> ProjectMembers { get; set; } = [];
    public ICollection<Milestone> Milestones { get; set; } = [];
    public ICollection<Issue> Issues { get; set; } = [];
}
