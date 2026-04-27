namespace ProjectIssueTracker.Core.Repositories;

public class IssueFilter
{
    public string? Status { get; set; }
    public string? Severity { get; set; }
    public string? Priority { get; set; }
    public string? Category { get; set; }
    public int? MilestoneId { get; set; }
    public string? AssigneeUpn { get; set; }
    public DateTime? From { get; set; }
    public DateTime? To { get; set; }
    public string? Search { get; set; }
}
