using Award.Api.Data;
using Award.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Award.Api.Services;

public interface IIntegrationStatusService
{
    Task<IntegrationStatusDto> GetStatusAsync();
}

public record IntegrationStatusDto(
    IntegrationSystemStatus AdpSync,
    IntegrationSystemStatus EmailDelivery,
    IntegrationSystemStatus PayrollExport,
    IntegrationSystemStatus ManagerNotifications
);

public record IntegrationSystemStatus(
    string Status,
    DateTime? LastRunTime,
    int? RecordsProcessed,
    int ErrorCountLast24H,
    string? LastError
);

public class IntegrationStatusService : IIntegrationStatusService
{
    private readonly AwardDbContext _db;

    public IntegrationStatusService(AwardDbContext db)
    {
        _db = db;
    }

    public async Task<IntegrationStatusDto> GetStatusAsync()
    {
        return new IntegrationStatusDto(
            await GetSystemStatusAsync(IntegrationType.ADPSync),
            await GetSystemStatusAsync(IntegrationType.EmailDelivery),
            await GetSystemStatusAsync(IntegrationType.PayrollExport),
            await GetSystemStatusAsync(IntegrationType.ManagerNotification)
        );
    }

    private async Task<IntegrationSystemStatus> GetSystemStatusAsync(IntegrationType type)
    {
        var last = await _db.IntegrationLogs
            .Where(l => l.IntegrationType == type)
            .OrderByDescending(l => l.StartedAt)
            .FirstOrDefaultAsync();

        var cutoff = DateTime.UtcNow.AddHours(-24);
        var errorCount = await _db.IntegrationLogs
            .CountAsync(l => l.IntegrationType == type &&
                             l.Status == IntegrationStatus.Failed &&
                             l.StartedAt >= cutoff);

        var lastError = await _db.IntegrationLogs
            .Where(l => l.IntegrationType == type && l.Status == IntegrationStatus.Failed)
            .OrderByDescending(l => l.StartedAt)
            .Select(l => l.ErrorMessage)
            .FirstOrDefaultAsync();

        return new IntegrationSystemStatus(
            last?.Status.ToString() ?? "NeverRun",
            last?.CompletedAt ?? last?.StartedAt,
            last?.RecordCount,
            errorCount,
            lastError
        );
    }
}
