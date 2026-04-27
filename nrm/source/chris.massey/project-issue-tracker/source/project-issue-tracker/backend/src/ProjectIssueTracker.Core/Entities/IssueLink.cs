namespace ProjectIssueTracker.Core.Entities;

public class IssueLink
{
    public int Id { get; set; }
    public int SourceIssueId { get; set; }
    public int TargetIssueId { get; set; }
    public string LinkType { get; set; } = string.Empty;
    public string CreatedByUpn { get; set; } = string.Empty;
    public DateTime CreatedDate { get; set; }

    // Navigation
    public Issue SourceIssue { get; set; } = null!;
    public Issue TargetIssue { get; set; } = null!;
}
