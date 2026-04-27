using StarLog.Api.DTOs.TimeEntries;
using StarLog.Api.Mappings;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using StarLog.Api.Repositories;

namespace StarLog.Api.Services;

public class TimeEntryService : ITimeEntryService
{
    private readonly ITimeEntryRepository _timeEntryRepository;
    private readonly IUserRepository _userRepository;
    private readonly IUserTaskPreferenceRepository _preferenceRepository;
    private readonly ILogger<TimeEntryService> _logger;

    public TimeEntryService(
        ITimeEntryRepository timeEntryRepository,
        IUserRepository userRepository,
        IUserTaskPreferenceRepository preferenceRepository,
        ILogger<TimeEntryService> logger)
    {
        _timeEntryRepository = timeEntryRepository;
        _userRepository = userRepository;
        _preferenceRepository = preferenceRepository;
        _logger = logger;
    }

    public async Task<TimeEntryDto?> GetTimeEntryAsync(int userId, DateOnly weekStart)
    {
        var entry = await _timeEntryRepository.GetByUserAndWeekAsync(userId, weekStart);
        return entry?.ToDto();
    }

    public async Task<(TimeEntryDto Dto, bool IsNew)> UpsertTimeEntryAsync(int userId, UpsertTimeEntryDto dto)
    {
        var existing = await _timeEntryRepository.GetByUserAndWeekAsync(userId, dto.WeekStartDate);

        if (existing is not null)
        {
            if (existing.Status != TimeEntryStatus.Draft)
                throw new InvalidOperationException("Only Draft time entries can be modified.");

            if (existing.UserId != userId)
                throw new UnauthorizedAccessException("You can only modify your own time entries.");

            return (await UpdateExistingEntry(existing, dto), false);
        }

        return (await CreateNewEntry(userId, dto), true);
    }

    private async Task<TimeEntryDto> CreateNewEntry(int userId, UpsertTimeEntryDto dto)
    {
        var entry = new TimeEntry
        {
            UserId = userId,
            WeekStartDate = dto.WeekStartDate,
            Status = TimeEntryStatus.Draft,
            Lines = dto.Lines.Select(l => new TimeEntryLine
            {
                TaskId = l.TaskItemId,
                Monday = l.Monday,
                Tuesday = l.Tuesday,
                Wednesday = l.Wednesday,
                Thursday = l.Thursday,
                Friday = l.Friday,
                Notes = l.Notes
            }).ToList()
        };

        CalculateTotals(entry);
        await _timeEntryRepository.AddAsync(entry);

        // Reload with navigation properties
        var saved = await _timeEntryRepository.GetByIdWithLinesAsync(entry.Id);
        return saved!.ToDto();
    }

    private async Task<TimeEntryDto> UpdateExistingEntry(TimeEntry existing, UpsertTimeEntryDto dto)
    {
        // Determine which lines to remove (exist in DB but not in request)
        var incomingLineIds = dto.Lines
            .Where(l => l.Id.HasValue)
            .Select(l => l.Id!.Value)
            .ToHashSet();

        var linesToRemove = existing.Lines
            .Where(l => !incomingLineIds.Contains(l.Id))
            .ToList();

        if (linesToRemove.Count > 0)
            await _timeEntryRepository.RemoveLinesAsync(linesToRemove);

        // Update existing lines and add new ones
        foreach (var lineDto in dto.Lines)
        {
            if (lineDto.Id.HasValue)
            {
                var existingLine = existing.Lines.FirstOrDefault(l => l.Id == lineDto.Id.Value);
                if (existingLine is not null)
                {
                    existingLine.TaskId = lineDto.TaskItemId;
                    existingLine.Monday = lineDto.Monday;
                    existingLine.Tuesday = lineDto.Tuesday;
                    existingLine.Wednesday = lineDto.Wednesday;
                    existingLine.Thursday = lineDto.Thursday;
                    existingLine.Friday = lineDto.Friday;
                    existingLine.Notes = lineDto.Notes;
                }
            }
            else
            {
                existing.Lines.Add(new TimeEntryLine
                {
                    TaskId = lineDto.TaskItemId,
                    Monday = lineDto.Monday,
                    Tuesday = lineDto.Tuesday,
                    Wednesday = lineDto.Wednesday,
                    Thursday = lineDto.Thursday,
                    Friday = lineDto.Friday,
                    Notes = lineDto.Notes
                });
            }
        }

        CalculateTotals(existing);
        await _timeEntryRepository.UpdateAsync(existing);

        // Reload with navigation properties
        var saved = await _timeEntryRepository.GetByIdWithLinesAsync(existing.Id);
        return saved!.ToDto();
    }

    private static void CalculateTotals(TimeEntry entry)
    {
        foreach (var line in entry.Lines)
        {
            // LineTotal is computed in the mapping, but we need TotalHours on the entity
        }

        entry.TotalHours = entry.Lines.Sum(l =>
            l.Monday + l.Tuesday + l.Wednesday + l.Thursday + l.Friday);
    }

    public async Task<TimeEntryDto> SubmitTimeEntryAsync(int userId, int timeEntryId)
    {
        var entry = await _timeEntryRepository.GetByIdWithLinesAsync(timeEntryId);
        if (entry is null)
            throw new KeyNotFoundException($"Time entry {timeEntryId} not found.");

        if (entry.UserId != userId)
            throw new UnauthorizedAccessException("You can only submit your own time entries.");

        if (entry.Status != TimeEntryStatus.Draft)
            throw new InvalidOperationException("Only Draft time entries can be submitted.");

        entry.Status = TimeEntryStatus.Submitted;
        entry.SubmittedAt = DateTime.UtcNow;
        await _timeEntryRepository.UpdateAsync(entry);

        // Update UserTaskPreferences for each line's task
        foreach (var line in entry.Lines)
        {
            await _preferenceRepository.UpsertAsync(userId, line.TaskId, 1);
        }

        _logger.LogInformation(
            "Time entry {TimeEntryId} transitioned from Draft to Submitted by user {UserId}",
            timeEntryId, userId);

        var saved = await _timeEntryRepository.GetByIdWithLinesAsync(entry.Id);
        return saved!.ToDto();
    }

    public async Task<TimeEntryDto> ApproveTimeEntryAsync(int approverId, int timeEntryId)
    {
        var entry = await _timeEntryRepository.GetByIdWithLinesAsync(timeEntryId);
        if (entry is null)
            throw new KeyNotFoundException($"Time entry {timeEntryId} not found.");

        if (entry.Status != TimeEntryStatus.Submitted)
            throw new InvalidOperationException("Only Submitted time entries can be approved.");

        var approver = await _userRepository.GetByIdAsync(approverId);
        if (approver is null)
            throw new UnauthorizedAccessException("Approver not found.");

        var isAdmin = approver.Role == UserRole.Admin;
        var isManager = approver.Role == UserRole.Manager && entry.User.ManagerId == approverId;

        if (!isAdmin && !isManager)
            throw new UnauthorizedAccessException("You can only approve time entries for your direct reports.");

        entry.Status = TimeEntryStatus.Approved;
        entry.ApprovedById = approverId;
        entry.ApprovedAt = DateTime.UtcNow;
        await _timeEntryRepository.UpdateAsync(entry);

        _logger.LogInformation(
            "Time entry {TimeEntryId} transitioned from Submitted to Approved by {ApproverId}",
            timeEntryId, approverId);

        var saved = await _timeEntryRepository.GetByIdWithLinesAsync(entry.Id);
        return saved!.ToDto();
    }

    public async Task<TimeEntryDto> RejectTimeEntryAsync(int approverId, int timeEntryId)
    {
        var entry = await _timeEntryRepository.GetByIdWithLinesAsync(timeEntryId);
        if (entry is null)
            throw new KeyNotFoundException($"Time entry {timeEntryId} not found.");

        if (entry.Status != TimeEntryStatus.Submitted)
            throw new InvalidOperationException("Only Submitted time entries can be rejected.");

        var approver = await _userRepository.GetByIdAsync(approverId);
        if (approver is null)
            throw new UnauthorizedAccessException("Approver not found.");

        var isAdmin = approver.Role == UserRole.Admin;
        var isManager = approver.Role == UserRole.Manager && entry.User.ManagerId == approverId;

        if (!isAdmin && !isManager)
            throw new UnauthorizedAccessException("You can only reject time entries for your direct reports.");

        entry.Status = TimeEntryStatus.Draft;
        entry.SubmittedAt = null;
        await _timeEntryRepository.UpdateAsync(entry);

        _logger.LogInformation(
            "Time entry {TimeEntryId} transitioned from Submitted to Draft (rejected) by {ApproverId}",
            timeEntryId, approverId);

        var saved = await _timeEntryRepository.GetByIdWithLinesAsync(entry.Id);
        return saved!.ToDto();
    }

    public async Task<PrepopulateResponseDto> GetPrepopulateAsync(int userId, DateOnly weekStart)
    {
        if (weekStart.DayOfWeek != DayOfWeek.Monday)
            throw new ArgumentException("weekStart must be a Monday.");

        var response = new PrepopulateResponseDto { WeekStartDate = weekStart };

        // Try prior week first
        var priorWeek = weekStart.AddDays(-7);
        var priorEntry = await _timeEntryRepository.GetByUserAndWeekWithLinesAsync(userId, priorWeek);

        if (priorEntry is not null && priorEntry.Lines.Count > 0)
        {
            response.Lines = priorEntry.Lines.Select(l => new PrepopulateLineDto
            {
                TaskItemId = l.TaskId,
                TaskItemName = l.TaskItem.Name,
                ProjectName = l.TaskItem.Project?.Name,
                Category = l.TaskItem.Category.ToString()
            }).ToList();

            return response;
        }

        // Fallback to top 5 preferences
        var preferences = await _preferenceRepository.GetByUserIdAsync(userId, 5);

        if (preferences.Count > 0)
        {
            response.Lines = preferences.Select(p => new PrepopulateLineDto
            {
                TaskItemId = p.TaskId,
                TaskItemName = p.TaskItem.Name,
                ProjectName = p.TaskItem.Project?.Name,
                Category = p.TaskItem.Category.ToString()
            }).ToList();
        }

        return response;
    }

    public async Task<List<TeamTimeEntryDto>> GetTeamTimeEntriesAsync(int requesterId, string requesterRole, DateOnly weekStart)
    {
        var users = requesterRole == "Admin"
            ? await _userRepository.GetAllAsync()
            : await _userRepository.GetByManagerIdAsync(requesterId);

        var userIds = users.Select(u => u.Id).ToList();
        var entries = await _timeEntryRepository.GetTeamEntriesAsync(userIds, weekStart);
        var entriesByUser = entries.ToDictionary(e => e.UserId);

        return users.Select(user =>
        {
            var hasEntry = entriesByUser.TryGetValue(user.Id, out var entry);
            var totalHours = hasEntry ? entry!.TotalHours : 0m;
            var status = hasEntry ? entry!.Status.ToString() : "None";
            var hasSubmitted = hasEntry && entry!.Status != Models.Enums.TimeEntryStatus.Draft;

            return new TeamTimeEntryDto
            {
                TimeEntryId = hasEntry ? entry!.Id : null,
                UserId = user.Id,
                DisplayName = user.DisplayName,
                ResourceType = user.ResourceType.ToString(),
                Role = user.Role.ToString(),
                ManagerName = user.Manager?.DisplayName ?? string.Empty,
                WeekStartDate = weekStart,
                Status = status,
                TotalHours = totalHours,
                IsOverThreshold = totalHours >= 45m,
                HasSubmitted = hasSubmitted
            };
        }).ToList();
    }
}
