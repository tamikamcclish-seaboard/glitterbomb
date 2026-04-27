namespace WorkCockpit.Api.Models;

public class WorkItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Title { get; set; } = string.Empty;
    public string? SourceOrigin { get; set; }
    public string Status { get; set; } = "New";
    public string Priority { get; set; } = "Medium";
    public string? Description { get; set; }
    public string? AssigneeId { get; set; }
    public string? AssigneeName { get; set; }
    public int? ExpectedUpdateCadenceDays { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public string CreatedByUserId { get; set; } = string.Empty;
    public string? CreatedByDisplayName { get; set; }
    public DateTimeOffset LastModifiedAt { get; set; } = DateTimeOffset.UtcNow;
    public string? LastModifiedByUserId { get; set; }
    public bool IsDeleted { get; set; } = false;
    public DateTimeOffset? DeletedAt { get; set; }
    public string? DeletedByUserId { get; set; }
    public DateTimeOffset? DelegatedAt { get; set; }
    public DateTimeOffset? LastUpdateLoggedAt { get; set; }
    public string? ClosureNote { get; set; }
    public DateTimeOffset? DueDate { get; set; }

    // Navigation
    public ICollection<UpdateLogEntry> UpdateLog { get; set; } = new List<UpdateLogEntry>();
    public ICollection<StatusHistory> StatusHistories { get; set; } = new List<StatusHistory>();
    public ICollection<TimeInStatusRecord> TimeInStatusRecords { get; set; } = new List<TimeInStatusRecord>();
}
