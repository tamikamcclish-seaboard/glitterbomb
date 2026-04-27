using Award.Api.DTOs.Employees;

namespace Award.Api.Services;

public interface IAdpSyncService
{
    Task<SyncResultDto> SyncEmployeesAsync();
}

public record SyncResultDto(
    string Status,
    int RecordsProcessed,
    int RecordsCreated,
    int RecordsUpdated,
    int RecordsSkipped,
    string? ErrorMessage,
    DateTime StartedAt,
    DateTime CompletedAt
);
