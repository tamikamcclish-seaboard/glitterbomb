namespace StarLog.Api.DTOs.TimeEntries;

public class TimeEntryLineDto
{
    public int Id { get; set; }
    public int TaskItemId { get; set; }
    public string TaskItemName { get; set; } = string.Empty;
    public string? ProjectName { get; set; }
    public string Category { get; set; } = string.Empty;
    public decimal Monday { get; set; }
    public decimal Tuesday { get; set; }
    public decimal Wednesday { get; set; }
    public decimal Thursday { get; set; }
    public decimal Friday { get; set; }
    public decimal LineTotal { get; set; }
    public string? Notes { get; set; }
}
