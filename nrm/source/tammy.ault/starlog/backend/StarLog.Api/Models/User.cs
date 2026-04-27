using StarLog.Api.Models.Enums;

namespace StarLog.Api.Models;

public class User
{
    public int Id { get; set; }
    public string EntraObjectId { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public ResourceType ResourceType { get; set; }
    public UserRole Role { get; set; } = UserRole.Resource;
    public int? ManagerId { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Navigation properties
    public User? Manager { get; set; }
    public ICollection<User> DirectReports { get; set; } = new List<User>();
    public ICollection<TimeEntry> TimeEntries { get; set; } = new List<TimeEntry>();
    public ICollection<TimeEntry> ApprovedTimeEntries { get; set; } = new List<TimeEntry>();
    public ICollection<UserTaskPreference> TaskPreferences { get; set; } = new List<UserTaskPreference>();
    public ICollection<EmailLog> EmailLogs { get; set; } = new List<EmailLog>();
}
