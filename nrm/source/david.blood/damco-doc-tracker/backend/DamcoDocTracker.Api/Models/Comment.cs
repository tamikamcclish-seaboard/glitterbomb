namespace DamcoDocTracker.Api.Models;

public class Comment
{
    public int Id { get; set; }
    public int DocumentId { get; set; }
    public string Body { get; set; } = string.Empty;
    public string AuthorName { get; set; } = string.Empty;
    public string AuthorEmail { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }

    public Document Document { get; set; } = null!;
}
