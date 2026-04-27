using System.Globalization;
using Microsoft.EntityFrameworkCore;
using StarLog.Api.Data;
using StarLog.Api.DTOs.Reports;
using StarLog.Api.Models;

namespace StarLog.Api.Repositories;

public class ReportRepository : IReportRepository
{
    private readonly StarLogDbContext _context;

    public ReportRepository(StarLogDbContext context)
    {
        _context = context;
    }

    public async Task<List<TimeEntryLine>> GetFilteredTimeEntryLinesAsync(ReportFilterDto filter, List<int>? scopedUserIds)
    {
        var query = _context.TimeEntryLines
            .Include(l => l.TimeEntry)
                .ThenInclude(e => e.User)
                    .ThenInclude(u => u.Manager)
            .Include(l => l.Project)
            .Include(l => l.TaskItem)
            .AsQueryable();

        query = ApplyFilters(query, filter, scopedUserIds);

        return await query.AsNoTracking().ToListAsync();
    }

    public async Task<List<TimeEntry>> GetUtilizationDataAsync(ReportFilterDto filter, List<int>? scopedUserIds)
    {
        var query = _context.TimeEntries
            .Include(e => e.User)
                .ThenInclude(u => u.Manager)
            .AsQueryable();

        if (scopedUserIds is not null)
            query = query.Where(e => scopedUserIds.Contains(e.UserId));

        if (filter.StartDate.HasValue)
            query = query.Where(e => e.WeekStartDate >= filter.StartDate.Value);

        if (filter.EndDate.HasValue)
            query = query.Where(e => e.WeekStartDate <= filter.EndDate.Value);

        if (filter.ResourceId.HasValue)
            query = query.Where(e => e.UserId == filter.ResourceId.Value);

        if (filter.ResourceType.HasValue)
            query = query.Where(e => e.User.ResourceType == filter.ResourceType.Value);

        if (filter.Role.HasValue)
            query = query.Where(e => e.User.Role == filter.Role.Value);

        if (filter.ManagerId.HasValue)
            query = query.Where(e => e.User.ManagerId == filter.ManagerId.Value);

        if (filter.WeekNumber.HasValue)
        {
            var weekNum = filter.WeekNumber.Value;
            query = query.Where(e =>
                ISOWeek.GetWeekOfYear(e.WeekStartDate.ToDateTime(TimeOnly.MinValue)) == weekNum);
        }

        return await query.AsNoTracking().ToListAsync();
    }

    private static IQueryable<TimeEntryLine> ApplyFilters(
        IQueryable<TimeEntryLine> query, ReportFilterDto filter, List<int>? scopedUserIds)
    {
        if (scopedUserIds is not null)
            query = query.Where(l => scopedUserIds.Contains(l.TimeEntry.UserId));

        if (filter.StartDate.HasValue)
            query = query.Where(l => l.TimeEntry.WeekStartDate >= filter.StartDate.Value);

        if (filter.EndDate.HasValue)
            query = query.Where(l => l.TimeEntry.WeekStartDate <= filter.EndDate.Value);

        if (filter.ResourceId.HasValue)
            query = query.Where(l => l.TimeEntry.UserId == filter.ResourceId.Value);

        if (filter.ProjectId.HasValue)
            query = query.Where(l => l.ProjectId == filter.ProjectId.Value);

        if (filter.TaskId.HasValue)
            query = query.Where(l => l.TaskId == filter.TaskId.Value);

        if (filter.ResourceType.HasValue)
            query = query.Where(l => l.TimeEntry.User.ResourceType == filter.ResourceType.Value);

        if (filter.Role.HasValue)
            query = query.Where(l => l.TimeEntry.User.Role == filter.Role.Value);

        if (filter.ManagerId.HasValue)
            query = query.Where(l => l.TimeEntry.User.ManagerId == filter.ManagerId.Value);

        if (filter.WeekNumber.HasValue)
        {
            var weekNum = filter.WeekNumber.Value;
            query = query.Where(l =>
                ISOWeek.GetWeekOfYear(l.TimeEntry.WeekStartDate.ToDateTime(TimeOnly.MinValue)) == weekNum);
        }

        return query;
    }
}
