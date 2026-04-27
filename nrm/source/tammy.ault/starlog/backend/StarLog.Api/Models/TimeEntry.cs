using StarLog.Api.Models.Enums;

namespace StarLog.Api.Models;

public class TimeEntry
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public DateOnly WeekStartDate { get; set; }
    public TimeEntryStatus Status { get; set; } = TimeEntryStatus.Draft;
    public int? ApprovedById { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public DateTime? SubmittedAt { get; set; }
    public decimal TotalHours { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Navigation properties
    public User User { get; set; } = null!;
    public User? ApprovedBy { get; set; }
    public ICollection<TimeEntryLine> Lines { get; set; } = new List<TimeEntryLine>();
}
