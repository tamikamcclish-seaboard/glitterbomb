namespace StarLog.Api.Models;

public class TimeEntryLine
{
    public int Id { get; set; }
    public int TimeEntryId { get; set; }
    public int? ProjectId { get; set; }
    public int TaskId { get; set; }
    public decimal Monday { get; set; }
    public decimal Tuesday { get; set; }
    public decimal Wednesday { get; set; }
    public decimal Thursday { get; set; }
    public decimal Friday { get; set; }
    public decimal EstimatedHours { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Navigation properties
    public TimeEntry TimeEntry { get; set; } = null!;
    public Project? Project { get; set; }
    public TaskItem TaskItem { get; set; } = null!;
}
