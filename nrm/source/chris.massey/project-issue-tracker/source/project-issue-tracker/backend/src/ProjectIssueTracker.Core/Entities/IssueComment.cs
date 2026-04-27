namespace ProjectIssueTracker.Core.Entities;

public class IssueComment
{
    public int Id { get; set; }
    public int IssueId { get; set; }
    public string CommentText { get; set; } = string.Empty;
    public string AuthorUpn { get; set; } = string.Empty;
    public DateTime CreatedDate { get; set; }
    public bool IsSystemGenerated { get; set; } = false;

    // Navigation
    public Issue Issue { get; set; } = null!;
}
