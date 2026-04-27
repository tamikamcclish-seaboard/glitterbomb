namespace WorkCockpit.Api.Models;

public class UpdateLogEntry
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WorkItemId { get; set; }
    public string EntryType { get; set; } = string.Empty;
    public string EntryText { get; set; } = string.Empty;
    public string AuthorUserId { get; set; } = string.Empty;
    public string AuthorDisplayName { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public WorkItem? WorkItem { get; set; }
}
