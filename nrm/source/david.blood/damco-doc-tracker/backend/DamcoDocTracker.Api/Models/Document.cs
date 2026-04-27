namespace DamcoDocTracker.Api.Models;

public class Document
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string DocumentType { get; set; } = string.Empty;
    public DateOnly DateReceived { get; set; }
    public string? Notes { get; set; }
    public string CurrentStatus { get; set; } = "Received";
    public DateTime CreatedAt { get; set; }
    public string CreatedBy { get; set; } = string.Empty;
    public DateTime UpdatedAt { get; set; }

    public ICollection<StatusHistory> StatusHistories { get; set; } = [];
    public ICollection<Comment> Comments { get; set; } = [];
}
