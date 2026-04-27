using StarLog.Api.Models.Enums;

namespace StarLog.Api.Models;

public class TaskItem
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int? ProjectId { get; set; }
    public TaskCategory Category { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Navigation properties
    public Project? Project { get; set; }
    public ICollection<TimeEntryLine> TimeEntryLines { get; set; } = new List<TimeEntryLine>();
    public ICollection<UserTaskPreference> UserTaskPreferences { get; set; } = new List<UserTaskPreference>();
}
