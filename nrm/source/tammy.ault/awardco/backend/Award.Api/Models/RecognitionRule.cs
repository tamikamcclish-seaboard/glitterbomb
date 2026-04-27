namespace Award.Api.Models;

public class RecognitionRule
{
    public int Id { get; set; }
    public EventType EventType { get; set; }
    public bool IsEnabled { get; set; } = true;
    public string EmailTemplateSubject { get; set; } = string.Empty;
    public string EmailTemplateBody { get; set; } = string.Empty;
    public string CardTemplateMessage { get; set; } = string.Empty;
    public int ManagerNotifyDaysBefore { get; set; } = 7;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
