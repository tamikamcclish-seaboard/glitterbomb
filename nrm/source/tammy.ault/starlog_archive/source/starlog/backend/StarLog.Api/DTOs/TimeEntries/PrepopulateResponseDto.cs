namespace StarLog.Api.DTOs.TimeEntries;

public class PrepopulateResponseDto
{
    public DateOnly WeekStartDate { get; set; }
    public List<PrepopulateLineDto> Lines { get; set; } = new();
}
