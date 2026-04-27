namespace ProjectIssueTracker.Core.Entities;

public class ProjectMemberRole
{
    public int ProjectMemberId { get; set; }
    public int ProjectRoleId { get; set; }
    public string AssignedByUpn { get; set; } = string.Empty;
    public DateTime AssignedDate { get; set; }

    // Navigation
    public ProjectMember ProjectMember { get; set; } = null!;
    public ProjectRole ProjectRole { get; set; } = null!;
}
