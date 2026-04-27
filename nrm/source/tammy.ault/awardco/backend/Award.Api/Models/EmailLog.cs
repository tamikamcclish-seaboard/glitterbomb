namespace Award.Api.Models;

public enum EmailType
{
    Recognition,
    ManagerNotification,
    RewardConfirmation
}

public enum EmailStatus
{
    Queued,
    Sent,
    Failed
}

public enum RecipientType
{
    Employee,
    Manager
}

public class EmailLog
{
    public int Id { get; set; }
    public int? RecognitionEventId { get; set; }
    public string RecipientEmail { get; set; } = string.Empty;
    public RecipientType RecipientType { get; set; }
    public EmailType EmailType { get; set; }
    public string Subject { get; set; } = string.Empty;
    public EmailStatus Status { get; set; } = EmailStatus.Queued;
    public string? ErrorMessage { get; set; }
    public DateTime? SentAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public RecognitionEvent? RecognitionEvent { get; set; }
}
