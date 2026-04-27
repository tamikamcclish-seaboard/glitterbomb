using System.Net;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;
using IvantiDashboard.Functions.Models;
using IvantiDashboard.Functions.Services;

namespace IvantiDashboard.Functions.Functions;

public class RefreshNowFunction
{
    private readonly IIvantiApiClient _ivantiClient;
    private readonly IBlobCacheService _cacheService;
    private readonly ILogger<RefreshNowFunction> _logger;

    public RefreshNowFunction(
        IIvantiApiClient ivantiClient,
        IBlobCacheService cacheService,
        ILogger<RefreshNowFunction> logger)
    {
        _ivantiClient = ivantiClient;
        _cacheService = cacheService;
        _logger = logger;
    }

    [Function("RefreshNow")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "refresh")] HttpRequestData req,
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

            var response = req.CreateResponse(HttpStatusCode.OK);
            await response.WriteAsJsonAsync(data, ct);
            return response;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ivanti API call failed during manual refresh");

            var errorResponse = req.CreateResponse(HttpStatusCode.BadGateway);
            await errorResponse.WriteAsJsonAsync(
                new { error = "Ivanti API unavailable" }, ct);
            return errorResponse;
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
