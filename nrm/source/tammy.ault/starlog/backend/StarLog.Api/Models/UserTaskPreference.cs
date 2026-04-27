namespace StarLog.Api.Models;

public class UserTaskPreference
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int? ProjectId { get; set; }
    public int TaskId { get; set; }
    public int UsageCount { get; set; }
    public DateTime LastUsedAt { get; set; }

    // Navigation properties
    public User User { get; set; } = null!;
    public Project? Project { get; set; }
    public TaskItem TaskItem { get; set; } = null!;
}
