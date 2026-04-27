namespace StarLog.Api.DTOs.TimeEntries;

public class UpsertTimeEntryLineDto
{
    public int? Id { get; set; }
    public int TaskItemId { get; set; }
    public decimal Monday { get; set; }
    public decimal Tuesday { get; set; }
    public decimal Wednesday { get; set; }
    public decimal Thursday { get; set; }
    public decimal Friday { get; set; }
    public string? Notes { get; set; }
}
