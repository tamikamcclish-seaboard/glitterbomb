using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using StarLog.Api.Repositories;

namespace StarLog.Api.Services;

public class AutoApprovalService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<AutoApprovalService> _logger;

    private static readonly TimeZoneInfo CstZone =
        TimeZoneInfo.FindSystemTimeZoneById("Central Standard Time");

    public AutoApprovalService(
        IServiceScopeFactory scopeFactory,
        ILogger<AutoApprovalService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("AutoApprovalService started");

        while (!stoppingToken.IsCancellationRequested)
        {
            var now = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, CstZone);
            var nextFriday8Am = GetNextFriday8Am(now);
            var delay = nextFriday8Am - now;

            if (delay > TimeSpan.Zero)
            {
                _logger.LogInformation(
                    "AutoApprovalService: next run at {NextRun} CST (in {Delay})",
                    nextFriday8Am, delay);

                try
                {
                    await Task.Delay(delay, stoppingToken);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
            }

            await AutoApproveSubmittedEntriesAsync();
        }
    }

    private async Task AutoApproveSubmittedEntriesAsync()
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var repo = scope.ServiceProvider.GetRequiredService<ITimeEntryRepository>();

            var now = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, CstZone);
            var currentWeekStart = GetMonday(DateOnly.FromDateTime(now));

            var entries = await repo.GetSubmittedEntriesBeforeWeekAsync(currentWeekStart);

            if (entries.Count == 0)
            {
                _logger.LogInformation("AutoApprovalService: no submitted entries to auto-approve");
                return;
            }

            foreach (var entry in entries)
            {
                entry.Status = TimeEntryStatus.Approved;
                entry.ApprovedAt = DateTime.UtcNow;
                await repo.UpdateAsync(entry);
            }

            _logger.LogInformation(
                "AutoApprovalService: auto-approved {Count} time entries", entries.Count);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "AutoApprovalService: error during auto-approval");
        }
    }

    private static DateTime GetNextFriday8Am(DateTime now)
    {
        var daysUntilFriday = ((int)DayOfWeek.Friday - (int)now.DayOfWeek + 7) % 7;
        var nextFriday = now.Date.AddDays(daysUntilFriday).AddHours(8);

        if (daysUntilFriday == 0 && now.TimeOfDay >= TimeSpan.FromHours(8))
        {
            nextFriday = nextFriday.AddDays(7);
        }

        return nextFriday;
    }

    private static DateOnly GetMonday(DateOnly date)
    {
        var dayOfWeek = date.DayOfWeek;
        var diff = dayOfWeek == DayOfWeek.Sunday ? -6 : (int)DayOfWeek.Monday - (int)dayOfWeek;
        return date.AddDays(diff);
    }
}
