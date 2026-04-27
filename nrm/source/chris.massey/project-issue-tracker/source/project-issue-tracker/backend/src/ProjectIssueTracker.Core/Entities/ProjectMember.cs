namespace ProjectIssueTracker.Core.Entities;

public class ProjectMember
{
    public int Id { get; set; }
    public int ProjectId { get; set; }
    public string UserUpn { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string AddedByUpn { get; set; } = string.Empty;
    public DateTime AddedDate { get; set; }
    public bool IsActive { get; set; } = true;

    // Navigation
    public Project Project { get; set; } = null!;
    public ICollection<ProjectMemberRole> ProjectMemberRoles { get; set; } = [];
}
