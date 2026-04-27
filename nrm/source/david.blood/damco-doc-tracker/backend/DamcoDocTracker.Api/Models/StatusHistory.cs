namespace DamcoDocTracker.Api.Models;

public class StatusHistory
{
    public int Id { get; set; }
    public int DocumentId { get; set; }
    public string Status { get; set; } = string.Empty;
    public string ChangedBy { get; set; } = string.Empty;
    public DateTime ChangedAt { get; set; }
    public string? Comment { get; set; }

    public Document Document { get; set; } = null!;
}
