namespace ProjectIssueTracker.Core.Entities;

public class ProjectRole
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
    public string CreatedByUpn { get; set; } = string.Empty;
    public DateTime CreatedDate { get; set; }

    // Navigation
    public ICollection<ProjectMemberRole> ProjectMemberRoles { get; set; } = [];
}
