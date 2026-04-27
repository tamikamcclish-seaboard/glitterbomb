namespace WorkCockpit.Api.Models;

public class TimeInStatusRecord
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WorkItemId { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTimeOffset StartedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? EndedAt { get; set; }
    public int? DurationMinutes { get; set; }

    public WorkItem? WorkItem { get; set; }
}
