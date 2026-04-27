namespace Award.Api.Models;

public enum CardStatus
{
    Queued,
    Generated,
    Printed,
    Distributed
}

public class PhysicalCardQueue
{
    public int Id { get; set; }
    public int RecognitionEventId { get; set; }
    public int EmployeeId { get; set; }
    public CardStatus CardStatus { get; set; } = CardStatus.Queued;
    public string? PdfPath { get; set; }
    public DateTime QueuedAt { get; set; } = DateTime.UtcNow;
    public DateTime? GeneratedAt { get; set; }
    public DateTime? PrintedAt { get; set; }
    public DateTime? DistributedAt { get; set; }

    public RecognitionEvent RecognitionEvent { get; set; } = null!;
    public Employee Employee { get; set; } = null!;
}
