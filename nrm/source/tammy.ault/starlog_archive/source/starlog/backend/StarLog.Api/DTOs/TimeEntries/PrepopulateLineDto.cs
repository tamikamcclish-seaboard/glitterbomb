namespace StarLog.Api.DTOs.TimeEntries;

public class PrepopulateLineDto
{
    public int TaskItemId { get; set; }
    public string TaskItemName { get; set; } = string.Empty;
    public string? ProjectName { get; set; }
    public string Category { get; set; } = string.Empty;
}
