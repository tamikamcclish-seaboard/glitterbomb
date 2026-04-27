namespace WorkCockpit.Api.Models;

public class StatusHistory
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WorkItemId { get; set; }
    public string? FromStatus { get; set; }
    public string ToStatus { get; set; } = string.Empty;
    public DateTimeOffset TransitionedAt { get; set; } = DateTimeOffset.UtcNow;
    public string TransitionedByUserId { get; set; } = string.Empty;
    public string? HoldReason { get; set; }
    public string? HoldContextSnapshot { get; set; }

    public WorkItem? WorkItem { get; set; }
}
