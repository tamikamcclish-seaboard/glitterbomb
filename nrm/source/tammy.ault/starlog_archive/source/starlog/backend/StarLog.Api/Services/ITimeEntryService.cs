using StarLog.Api.DTOs.TimeEntries;

namespace StarLog.Api.Services;

public interface ITimeEntryService
{
    Task<TimeEntryDto?> GetTimeEntryAsync(int userId, DateOnly weekStart);
    Task<(TimeEntryDto Dto, bool IsNew)> UpsertTimeEntryAsync(int userId, UpsertTimeEntryDto dto);
    Task<TimeEntryDto> SubmitTimeEntryAsync(int userId, int timeEntryId);
    Task<TimeEntryDto> ApproveTimeEntryAsync(int approverId, int timeEntryId);
    Task<TimeEntryDto> RejectTimeEntryAsync(int approverId, int timeEntryId);
    Task<PrepopulateResponseDto> GetPrepopulateAsync(int userId, DateOnly weekStart);
    Task<List<TeamTimeEntryDto>> GetTeamTimeEntriesAsync(int requesterId, string requesterRole, DateOnly weekStart);
}
