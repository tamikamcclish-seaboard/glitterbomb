using StarLog.Api.DTOs.Dashboard;
using StarLog.Api.Models.Enums;
using StarLog.Api.Repositories;

namespace StarLog.Api.Services;

public class DashboardService : IDashboardService
{
    private const decimal StandardHours = 40m;
    private const decimal OverThreshold = 45m;
    private const int TrendWeeks = 4;

    private readonly ITimeEntryRepository _timeEntryRepository;
    private readonly IUserRepository _userRepository;

    public DashboardService(ITimeEntryRepository timeEntryRepository, IUserRepository userRepository)
    {
        _timeEntryRepository = timeEntryRepository;
        _userRepository = userRepository;
    }

    public async Task<PersonalDashboardDto> GetPersonalDashboardAsync(int userId, DateOnly weekStart)
    {
        // Current week entry with lines for breakdowns
        var currentEntry = await _timeEntryRepository.GetByUserAndWeekWithLinesAsync(userId, weekStart);

        var currentWeekHours = currentEntry?.TotalHours ?? 0m;
        var status = currentEntry?.Status.ToString() ?? "None";

        // Breakdowns from current week lines
        var breakdownByProject = new List<HoursBreakdownDto>();
        var breakdownByCategory = new List<HoursBreakdownDto>();

        if (currentEntry?.Lines is { Count: > 0 })
        {
            // Project breakdown
            var projectGroups = currentEntry.Lines
                .GroupBy(l => l.Project?.Name ?? "Unassigned")
                .Select(g => new
                {
                    Name = g.Key,
                    Hours = g.Sum(l => l.Monday + l.Tuesday + l.Wednesday + l.Thursday + l.Friday)
                })
                .ToList();

            var totalLineHours = projectGroups.Sum(p => p.Hours);

            breakdownByProject = projectGroups.Select(p => new HoursBreakdownDto
            {
                Name = p.Name,
                Hours = p.Hours,
                Percentage = totalLineHours > 0 ? Math.Round(p.Hours / totalLineHours * 100, 1) : 0
            }).ToList();

            // Category breakdown
            var categoryGroups = currentEntry.Lines
                .GroupBy(l => l.TaskItem.Category.ToString())
                .Select(g => new
                {
                    Name = g.Key,
                    Hours = g.Sum(l => l.Monday + l.Tuesday + l.Wednesday + l.Thursday + l.Friday)
                })
                .ToList();

            breakdownByCategory = categoryGroups.Select(c => new HoursBreakdownDto
            {
                Name = c.Name,
                Hours = c.Hours,
                Percentage = totalLineHours > 0 ? Math.Round(c.Hours / totalLineHours * 100, 1) : 0
            }).ToList();
        }

        // Monthly trend — last 4 weeks (including current)
        var trendStart = weekStart.AddDays(-7 * (TrendWeeks - 1));
        var trendEntries = await _timeEntryRepository.GetUserEntriesForDateRangeAsync(userId, trendStart, weekStart);

        var monthlyTrend = new List<WeeklyTrendDto>();
        for (var i = 0; i < TrendWeeks; i++)
        {
            var trendWeek = trendStart.AddDays(7 * i);
            var entry = trendEntries.FirstOrDefault(e => e.WeekStartDate == trendWeek);
            monthlyTrend.Add(new WeeklyTrendDto
            {
                WeekStartDate = trendWeek,
                TotalHours = entry?.TotalHours ?? 0m,
                Status = entry?.Status.ToString() ?? "None"
            });
        }

        return new PersonalDashboardDto
        {
            CurrentWeekHours = currentWeekHours,
            StandardHours = StandardHours,
            IsOverThreshold = currentWeekHours >= OverThreshold,
            Status = status,
            WeekStartDate = weekStart,
            BreakdownByProject = breakdownByProject,
            BreakdownByCategory = breakdownByCategory,
            MonthlyTrend = monthlyTrend
        };
    }

    public async Task<TeamDashboardDto> GetTeamDashboardAsync(int requesterId, string role, DateOnly weekStart)
    {
        // Get team members based on role
        List<Models.User> teamMembers;
        if (role == UserRole.Admin.ToString())
        {
            teamMembers = await _userRepository.GetAllAsync();
        }
        else
        {
            teamMembers = await _userRepository.GetByManagerIdAsync(requesterId);
        }

        var activeMembers = teamMembers.Where(u => u.IsActive).ToList();
        var memberIds = activeMembers.Select(u => u.Id).ToList();

        // Get entries for the week
        var entries = await _timeEntryRepository.GetTeamEntriesForWeekAsync(memberIds, weekStart);
        var entryByUser = entries.ToDictionary(e => e.UserId);

        var members = activeMembers.Select(user =>
        {
            entryByUser.TryGetValue(user.Id, out var entry);
            var totalHours = entry?.TotalHours ?? 0m;
            var entryStatus = entry?.Status;

            return new TeamMemberSummaryDto
            {
                UserId = user.Id,
                DisplayName = user.DisplayName,
                ResourceType = user.ResourceType.ToString(),
                TotalHours = totalHours,
                Status = entryStatus?.ToString() ?? "None",
                IsOverThreshold = totalHours >= OverThreshold,
                HasSubmitted = entryStatus is TimeEntryStatus.Submitted or TimeEntryStatus.Approved
            };
        }).ToList();

        var submittedCount = members.Count(m => m.Status == TimeEntryStatus.Submitted.ToString());
        var approvedCount = members.Count(m => m.Status == TimeEntryStatus.Approved.ToString());
        var missingCount = members.Count(m => m.Status == "None" || m.Status == TimeEntryStatus.Draft.ToString());

        return new TeamDashboardDto
        {
            WeekStartDate = weekStart,
            TotalMembers = activeMembers.Count,
            SubmittedCount = submittedCount,
            MissingCount = missingCount,
            ApprovedCount = approvedCount,
            Members = members
        };
    }
}
