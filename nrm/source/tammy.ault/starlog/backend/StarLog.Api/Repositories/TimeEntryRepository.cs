using Microsoft.EntityFrameworkCore;
using StarLog.Api.Data;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;

namespace StarLog.Api.Repositories;

public class TimeEntryRepository : ITimeEntryRepository
{
    private readonly StarLogDbContext _context;

    public TimeEntryRepository(StarLogDbContext context)
    {
        _context = context;
    }

    public async Task<TimeEntry?> GetByUserAndWeekAsync(int userId, DateOnly weekStart)
    {
        return await _context.TimeEntries
            .Include(e => e.User)
            .Include(e => e.Lines)
                .ThenInclude(l => l.TaskItem)
                    .ThenInclude(t => t.Project)
            .FirstOrDefaultAsync(e => e.UserId == userId && e.WeekStartDate == weekStart);
    }

    public async Task<TimeEntry?> GetByIdAsync(int id)
    {
        return await _context.TimeEntries
            .Include(e => e.User)
            .FirstOrDefaultAsync(e => e.Id == id);
    }

    public async Task<TimeEntry?> GetByIdWithLinesAsync(int id)
    {
        return await _context.TimeEntries
            .Include(e => e.User)
            .Include(e => e.Lines)
                .ThenInclude(l => l.TaskItem)
                    .ThenInclude(t => t.Project)
            .FirstOrDefaultAsync(e => e.Id == id);
    }

    public async Task AddAsync(TimeEntry timeEntry)
    {
        _context.TimeEntries.Add(timeEntry);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(TimeEntry timeEntry)
    {
        _context.TimeEntries.Update(timeEntry);
        await _context.SaveChangesAsync();
    }

    public async Task<TimeEntry?> GetLatestByUserAsync(int userId)
    {
        return await _context.TimeEntries
            .Include(e => e.Lines)
                .ThenInclude(l => l.TaskItem)
                    .ThenInclude(t => t.Project)
            .Where(e => e.UserId == userId)
            .OrderByDescending(e => e.WeekStartDate)
            .FirstOrDefaultAsync();
    }

    public async Task RemoveLinesAsync(IEnumerable<TimeEntryLine> lines)
    {
        _context.TimeEntryLines.RemoveRange(lines);
        await _context.SaveChangesAsync();
    }

    public async Task<TimeEntry?> GetByUserAndWeekWithLinesAsync(int userId, DateOnly weekStart)
    {
        return await _context.TimeEntries
            .Include(e => e.Lines)
                .ThenInclude(l => l.TaskItem)
                    .ThenInclude(t => t.Project)
            .FirstOrDefaultAsync(e => e.UserId == userId && e.WeekStartDate == weekStart);
    }

    public async Task<List<TimeEntry>> GetTeamEntriesAsync(List<int> userIds, DateOnly weekStart)
    {
        return await _context.TimeEntries
            .Include(e => e.User)
                .ThenInclude(u => u.Manager)
            .Where(e => userIds.Contains(e.UserId) && e.WeekStartDate == weekStart)
            .ToListAsync();
    }

    public async Task<List<TimeEntry>> GetUserEntriesForDateRangeAsync(int userId, DateOnly startWeek, DateOnly endWeek)
    {
        return await _context.TimeEntries
            .Include(e => e.Lines)
                .ThenInclude(l => l.TaskItem)
                    .ThenInclude(t => t.Project)
            .Where(e => e.UserId == userId && e.WeekStartDate >= startWeek && e.WeekStartDate <= endWeek)
            .OrderBy(e => e.WeekStartDate)
            .ToListAsync();
    }

    public async Task<List<TimeEntry>> GetTeamEntriesForWeekAsync(List<int> userIds, DateOnly weekStart)
    {
        return await _context.TimeEntries
            .Include(e => e.User)
            .Where(e => userIds.Contains(e.UserId) && e.WeekStartDate == weekStart)
            .ToListAsync();
    }

    public async Task<List<TimeEntry>> GetSubmittedEntriesBeforeWeekAsync(DateOnly weekStart)
    {
        return await _context.TimeEntries
            .Where(e => e.Status == TimeEntryStatus.Submitted && e.WeekStartDate <= weekStart)
            .ToListAsync();
    }
}
