using StarLog.Api.Models.Enums;

namespace StarLog.Api.Models;

public class EmailLog
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public DateOnly WeekStartDate { get; set; }
    public DateTime SentAt { get; set; }
    public EmailType EmailType { get; set; }
    public bool Success { get; set; }

    // Navigation properties
    public User User { get; set; } = null!;
}
