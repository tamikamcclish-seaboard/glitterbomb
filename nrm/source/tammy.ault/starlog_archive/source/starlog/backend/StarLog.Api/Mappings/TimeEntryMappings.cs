using StarLog.Api.DTOs.TimeEntries;
using StarLog.Api.Models;

namespace StarLog.Api.Mappings;

public static class TimeEntryMappings
{
    public static TimeEntryDto ToDto(this TimeEntry entry)
    {
        return new TimeEntryDto
        {
            Id = entry.Id,
            UserId = entry.UserId,
            UserDisplayName = entry.User?.DisplayName ?? string.Empty,
            WeekStartDate = entry.WeekStartDate,
            Status = entry.Status.ToString(),
            TotalHours = entry.TotalHours,
            Lines = entry.Lines.Select(l => l.ToDto()).ToList(),
            CreatedAt = entry.CreatedAt,
            UpdatedAt = entry.UpdatedAt
        };
    }

    public static TimeEntryLineDto ToDto(this TimeEntryLine line)
    {
        return new TimeEntryLineDto
        {
            Id = line.Id,
            TaskItemId = line.TaskId,
            TaskItemName = line.TaskItem?.Name ?? string.Empty,
            ProjectName = line.TaskItem?.Project?.Name,
            Category = line.TaskItem?.Category.ToString() ?? string.Empty,
            Monday = line.Monday,
            Tuesday = line.Tuesday,
            Wednesday = line.Wednesday,
            Thursday = line.Thursday,
            Friday = line.Friday,
            LineTotal = line.Monday + line.Tuesday + line.Wednesday + line.Thursday + line.Friday,
            Notes = line.Notes
        };
    }
}
