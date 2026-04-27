using StarLog.Api.DTOs.Reports;
using StarLog.Api.Models;
using StarLog.Api.Repositories;

namespace StarLog.Api.Services;

public class ReportService : IReportService
{
    private const decimal OverThreshold = 45m;
    private const decimal StandardWeeklyHours = 40m;

    private readonly IReportRepository _reportRepository;
    private readonly IProjectRepository _projectRepository;

    public ReportService(IReportRepository reportRepository, IProjectRepository projectRepository)
    {
        _reportRepository = reportRepository;
        _projectRepository = projectRepository;
    }

    public async Task<PagedResultDto<ByResourceReportRow>> GetByResourceReportAsync(
        ReportFilterDto filter, List<int>? scopedUserIds)
    {
        var rows = await GetByResourceRowsAsync(filter, scopedUserIds);
        return Paginate(rows, filter.Page, filter.PageSize);
    }

    public async Task<List<ByResourceReportRow>> GetAllByResourceReportAsync(
        ReportFilterDto filter, List<int>? scopedUserIds)
    {
        return await GetByResourceRowsAsync(filter, scopedUserIds);
    }

    private async Task<List<ByResourceReportRow>> GetByResourceRowsAsync(
        ReportFilterDto filter, List<int>? scopedUserIds)
    {
        var lines = await _reportRepository.GetFilteredTimeEntryLinesAsync(filter, scopedUserIds);
        var actualHoursByProject = await _projectRepository.GetActualHoursByProjectAsync();
        var allProjects = await _projectRepository.GetAllAsync(true);
        var projectLookup = allProjects.ToDictionary(p => p.Id);

        var rows = lines.Select(l =>
        {
            var projAllocated = l.ProjectId.HasValue && projectLookup.TryGetValue(l.ProjectId.Value, out var p)
                ? p.AllocatedHours : null;
            var projActual = l.ProjectId.HasValue
                ? actualHoursByProject.GetValueOrDefault(l.ProjectId.Value) : 0m;

            return new ByResourceReportRow
            {
                ResourceName = l.TimeEntry.User.DisplayName,
                ResourceType = l.TimeEntry.User.ResourceType.ToString(),
                Role = l.TimeEntry.User.Role.ToString(),
                ManagerName = l.TimeEntry.User.Manager?.DisplayName,
                WeekStartDate = l.TimeEntry.WeekStartDate,
                ProjectName = l.Project?.Name,
                TaskName = l.TaskItem.Name,
                Category = l.TaskItem.Category.ToString(),
                TotalHours = l.Monday + l.Tuesday + l.Wednesday + l.Thursday + l.Friday,
                Status = l.TimeEntry.Status.ToString(),
                IsOverThreshold = l.TimeEntry.TotalHours >= OverThreshold,
                AllocatedHours = projAllocated,
                ActualHours = projActual,
                RemainingHours = projAllocated.HasValue ? projAllocated.Value - projActual : null,
            };
        }).ToList();

        return ApplySort(rows, filter.SortBy, filter.SortDirection);
    }

    public async Task<PagedResultDto<ByProjectReportRow>> GetByProjectReportAsync(
        ReportFilterDto filter, List<int>? scopedUserIds)
    {
        var rows = await GetByProjectRowsAsync(filter, scopedUserIds);
        return Paginate(rows, filter.Page, filter.PageSize);
    }

    public async Task<List<ByProjectReportRow>> GetAllByProjectReportAsync(
        ReportFilterDto filter, List<int>? scopedUserIds)
    {
        return await GetByProjectRowsAsync(filter, scopedUserIds);
    }

    private async Task<List<ByProjectReportRow>> GetByProjectRowsAsync(
        ReportFilterDto filter, List<int>? scopedUserIds)
    {
        var lines = await _reportRepository.GetFilteredTimeEntryLinesAsync(filter, scopedUserIds);
        var actualHoursByProject = await _projectRepository.GetActualHoursByProjectAsync();
        var allProjects = await _projectRepository.GetAllAsync(true);
        var projectLookup = allProjects.ToDictionary(p => p.Id);

        var rows = lines.Select(l =>
        {
            var projAllocated = l.ProjectId.HasValue && projectLookup.TryGetValue(l.ProjectId.Value, out var p)
                ? p.AllocatedHours : null;
            var projActual = l.ProjectId.HasValue
                ? actualHoursByProject.GetValueOrDefault(l.ProjectId.Value) : 0m;

            return new ByProjectReportRow
            {
                ProjectName = l.Project?.Name,
                ResourceName = l.TimeEntry.User.DisplayName,
                TaskName = l.TaskItem.Name,
                WeekStartDate = l.TimeEntry.WeekStartDate,
                TotalHours = l.Monday + l.Tuesday + l.Wednesday + l.Thursday + l.Friday,
                ResourceType = l.TimeEntry.User.ResourceType.ToString(),
                AllocatedHours = projAllocated,
                ActualHours = projActual,
                RemainingHours = projAllocated.HasValue ? projAllocated.Value - projActual : null,
            };
        }).ToList();

        return ApplySort(rows, filter.SortBy, filter.SortDirection);
    }

    public async Task<PagedResultDto<UtilizationReportRow>> GetUtilizationReportAsync(
        ReportFilterDto filter, List<int>? scopedUserIds)
    {
        var rows = await GetUtilizationRowsAsync(filter, scopedUserIds);
        return Paginate(rows, filter.Page, filter.PageSize);
    }

    public async Task<List<UtilizationReportRow>> GetAllUtilizationReportAsync(
        ReportFilterDto filter, List<int>? scopedUserIds)
    {
        return await GetUtilizationRowsAsync(filter, scopedUserIds);
    }

    private async Task<List<UtilizationReportRow>> GetUtilizationRowsAsync(
        ReportFilterDto filter, List<int>? scopedUserIds)
    {
        var entries = await _reportRepository.GetUtilizationDataAsync(filter, scopedUserIds);

        // Determine weeks in period
        int weeksInPeriod;
        if (filter.StartDate.HasValue && filter.EndDate.HasValue)
        {
            var totalDays = filter.EndDate.Value.DayNumber - filter.StartDate.Value.DayNumber;
            weeksInPeriod = Math.Max(1, (int)Math.Ceiling(totalDays / 7.0));
        }
        else if (entries.Count > 0)
        {
            var distinctWeeks = entries.Select(e => e.WeekStartDate).Distinct().Count();
            weeksInPeriod = Math.Max(1, distinctWeeks);
        }
        else
        {
            weeksInPeriod = 1;
        }

        var rows = entries
            .GroupBy(e => e.UserId)
            .Select(g =>
            {
                var user = g.First().User;
                var totalHours = g.Sum(e => e.TotalHours);
                var weeksWithEntries = g.Select(e => e.WeekStartDate).Distinct().Count();
                var standardHours = weeksInPeriod * StandardWeeklyHours;
                var utilization = standardHours > 0
                    ? Math.Round(totalHours / standardHours * 100, 1)
                    : 0m;

                return new UtilizationReportRow
                {
                    ResourceName = user.DisplayName,
                    ResourceType = user.ResourceType.ToString(),
                    Role = user.Role.ToString(),
                    TotalHoursLogged = totalHours,
                    StandardHours = standardHours,
                    UtilizationPercent = utilization,
                    WeeksWithEntries = weeksWithEntries,
                    WeeksInPeriod = weeksInPeriod
                };
            }).ToList();

        return ApplySort(rows, filter.SortBy, filter.SortDirection);
    }

    private static List<T> ApplySort<T>(List<T> rows, string sortBy, string sortDirection)
    {
        var property = typeof(T).GetProperty(sortBy,
            System.Reflection.BindingFlags.IgnoreCase | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance);

        if (property is null)
            return rows;

        return sortDirection.Equals("asc", StringComparison.OrdinalIgnoreCase)
            ? rows.OrderBy(r => property.GetValue(r)).ToList()
            : rows.OrderByDescending(r => property.GetValue(r)).ToList();
    }

    private static PagedResultDto<T> Paginate<T>(List<T> rows, int page, int pageSize)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        return new PagedResultDto<T>
        {
            TotalCount = rows.Count,
            Page = page,
            PageSize = pageSize,
            Items = rows
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToList()
        };
    }
}
