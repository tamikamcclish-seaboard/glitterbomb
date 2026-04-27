using StarLog.Api.Models;

namespace StarLog.Api.Repositories;

public interface ITimeEntryRepository
{
    Task<TimeEntry?> GetByUserAndWeekAsync(int userId, DateOnly weekStart);
    Task<TimeEntry?> GetByIdAsync(int id);
    Task<TimeEntry?> GetByIdWithLinesAsync(int id);
    Task AddAsync(TimeEntry timeEntry);
    Task UpdateAsync(TimeEntry timeEntry);
    Task<TimeEntry?> GetLatestByUserAsync(int userId);
    Task RemoveLinesAsync(IEnumerable<TimeEntryLine> lines);
    Task<TimeEntry?> GetByUserAndWeekWithLinesAsync(int userId, DateOnly weekStart);
    Task<List<TimeEntry>> GetTeamEntriesAsync(List<int> userIds, DateOnly weekStart);
    Task<List<TimeEntry>> GetUserEntriesForDateRangeAsync(int userId, DateOnly startWeek, DateOnly endWeek);
    Task<List<TimeEntry>> GetTeamEntriesForWeekAsync(List<int> userIds, DateOnly weekStart);
    Task<List<TimeEntry>> GetSubmittedEntriesBeforeWeekAsync(DateOnly weekStart);
}
