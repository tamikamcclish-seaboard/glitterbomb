namespace StarLog.Api.DTOs.TimeEntries;

public class UpsertTimeEntryDto
{
    public DateOnly WeekStartDate { get; set; }
    public List<UpsertTimeEntryLineDto> Lines { get; set; } = new();
}
