using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using IvantiDashboard.Functions.Models;
using IvantiDashboard.Functions.Services;

namespace IvantiDashboard.Functions.Functions;

public class RefreshTimerFunction
{
    private readonly IIvantiApiClient _ivantiClient;
    private readonly IBlobCacheService _cacheService;
    private readonly ILogger<RefreshTimerFunction> _logger;

    public RefreshTimerFunction(
        IIvantiApiClient ivantiClient,
        IBlobCacheService cacheService,
        ILogger<RefreshTimerFunction> logger)
    {
        _ivantiClient = ivantiClient;
        _cacheService = cacheService;
        _logger = logger;
    }

    [Function("RefreshTimer")]
    public async Task Run(
        [TimerTrigger("0 0 11 * * 1-5")] TimerInfo timer,
        CancellationToken ct)
    {
        try
        {
            var incidents = await _ivantiClient.GetSev1IncidentsAsync(ct);
            var problems = await _ivantiClient.GetProblemsAsync(ct);
            var now = DateTimeOffset.UtcNow;

            var data = new DashboardData
            {
                Incidents = incidents,
                Problems = problems,
                LastRefresh = now
            };

            await _cacheService.WriteDashboardDataAsync(data, ct);

            var status = new RefreshStatus
            {
                LastRefresh = now,
                Status = "success",
                NextScheduled = ComputeNextWeekday1100Utc(now)
            };
            await _cacheService.WriteRefreshStatusAsync(status, ct);

            _logger.LogInformation("Scheduled refresh completed at {Timestamp}", now);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Scheduled refresh failed");

            var failureStatus = new RefreshStatus
            {
                LastRefresh = DateTimeOffset.UtcNow,
                Status = "failure",
                NextScheduled = ComputeNextWeekday1100Utc(DateTimeOffset.UtcNow)
            };
            await _cacheService.WriteRefreshStatusAsync(failureStatus, ct);
        }
    }

    private static string ComputeNextWeekday1100Utc(DateTimeOffset from)
    {
        var next = from.UtcDateTime.Date.AddHours(11);
        if (from.UtcDateTime >= next)
            next = next.AddDays(1);
        while (next.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
            next = next.AddDays(1);
        return next.ToString("O");
    }
}
