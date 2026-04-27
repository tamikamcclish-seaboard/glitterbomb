using System.Net;
using Microsoft.Azure.Cosmos;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;

namespace ThreeGtmsOms.Functions.Dashboard;

/// <summary>
/// Returns aggregated summary statistics for the monitoring dashboard.
/// GET /api/dashboard/summary
/// Requires: Bearer token with access_as_user scope (validated by EasyAuth on SWA/Functions)
/// </summary>
public class DashboardSummaryFunction
{
    private readonly CosmosClient _cosmos;
    private readonly ILogger<DashboardSummaryFunction> _logger;

    // Container names match PLAN.md CosmosDB schema
    private const string DbName = "ThreeGtmsTracking";
    private const string ProcessedLoadsContainer = "ProcessedLoads";
    private const string AnalyticsLogContainer = "AnalyticsLog";
    private const string ErrorLogContainer = "ErrorLog";
    private const string PollingStateContainer = "PollingState";

    public DashboardSummaryFunction(CosmosClient cosmos, ILogger<DashboardSummaryFunction> logger)
    {
        _cosmos = cosmos;
        _logger = logger;
    }

    [Function("DashboardSummary")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "dashboard/summary")] HttpRequestData req)
    {
        _logger.LogInformation("Dashboard summary requested");

        var todayStart = DateTime.UtcNow.Date;
        var last24hStart = DateTime.UtcNow.AddHours(-24);
        var last7dStart = DateTime.UtcNow.AddDays(-7);

        try
        {
            var (todayOps, todayAnalytics, todayErrors, todayDupes) = await GetTodayCountsAsync(todayStart);
            var (last24hTotal, last24hFailed) = await GetRangeCountsAsync(ProcessedLoadsContainer, last24hStart);
            var (last7dTotal, _) = await GetRangeCountsAsync(ProcessedLoadsContainer, last7dStart);
            var pollingState = await GetPollingStateAsync();
            var recentErrors = await GetRecentErrorsAsync(10);
            var trend = await GetHourlyTrendAsync(last24hStart);

            var totalToday = todayOps + todayDupes;
            var successRate = totalToday > 0
                ? Math.Round((double)(todayOps) / totalToday * 100, 1)
                : 100.0;

            var summary = new
            {
                today = new
                {
                    totalReceived = totalToday,
                    operationalSuccess = todayOps,
                    analyticsSuccess = todayAnalytics,
                    failed = todayErrors,
                    duplicates = todayDupes,
                    successRate
                },
                last24h = new
                {
                    totalReceived = last24hTotal,
                    failed = last24hFailed,
                    successRate = last24hTotal > 0
                        ? Math.Round((double)(last24hTotal - last24hFailed) / last24hTotal * 100, 1)
                        : 100.0
                },
                last7d = new
                {
                    totalReceived = last7dTotal,
                    failed = 0,
                    avgPerDay = Math.Round((double)last7dTotal / 7, 0)
                },
                polling = pollingState,
                recentErrors,
                processingTrend = trend
            };

            var response = req.CreateResponse(HttpStatusCode.OK);
            await response.WriteAsJsonAsync(summary);
            return response;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error building dashboard summary");
            return req.CreateResponse(HttpStatusCode.InternalServerError);
        }
    }

    private async Task<(int opsSuccess, int analyticsSuccess, int errors, int dupes)> GetTodayCountsAsync(DateTime todayStart)
    {
        var container = _cosmos.GetContainer(DbName, ProcessedLoadsContainer);

        var query = new QueryDefinition(
            "SELECT VALUE COUNT(1) FROM c WHERE c.processedAt >= @since AND c.status = 'Success'")
            .WithParameter("@since", todayStart.ToString("O"));

        var opsSuccess = await ScalarInt(container, query);

        var dupeQuery = new QueryDefinition(
            "SELECT VALUE COUNT(1) FROM c WHERE c.processedAt >= @since AND c.status = 'Duplicate'")
            .WithParameter("@since", todayStart.ToString("O"));
        var dupes = await ScalarInt(container, dupeQuery);

        var analyticsContainer = _cosmos.GetContainer(DbName, AnalyticsLogContainer);
        var analyticsQuery = new QueryDefinition(
            "SELECT VALUE COUNT(1) FROM c WHERE c.processedAt >= @since AND c.status = 'Success'")
            .WithParameter("@since", todayStart.ToString("O"));
        var analyticsSuccess = await ScalarInt(analyticsContainer, analyticsQuery);

        var errorContainer = _cosmos.GetContainer(DbName, ErrorLogContainer);
        var errorQuery = new QueryDefinition(
            "SELECT VALUE COUNT(1) FROM c WHERE c.timestamp >= @since")
            .WithParameter("@since", todayStart.ToString("O"));
        var errors = await ScalarInt(errorContainer, errorQuery);

        return (opsSuccess, analyticsSuccess, errors, dupes);
    }

    private async Task<(int total, int failed)> GetRangeCountsAsync(string containerName, DateTime since)
    {
        var container = _cosmos.GetContainer(DbName, containerName);

        var totalQuery = new QueryDefinition(
            "SELECT VALUE COUNT(1) FROM c WHERE c.processedAt >= @since")
            .WithParameter("@since", since.ToString("O"));
        var total = await ScalarInt(container, totalQuery);

        var failedQuery = new QueryDefinition(
            "SELECT VALUE COUNT(1) FROM c WHERE c.processedAt >= @since AND (c.status = 'Failed' OR c.status = 'DeadLettered')")
            .WithParameter("@since", since.ToString("O"));
        var failed = await ScalarInt(container, failedQuery);

        return (total, failed);
    }

    private async Task<object> GetPollingStateAsync()
    {
        try
        {
            var container = _cosmos.GetContainer(DbName, PollingStateContainer);
            var query = new QueryDefinition("SELECT TOP 1 * FROM c ORDER BY c._ts DESC");
            using var iter = container.GetItemQueryIterator<dynamic>(query);
            if (iter.HasMoreResults)
            {
                var page = await iter.ReadNextAsync();
                var item = page.FirstOrDefault();
                if (item != null) return item;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not fetch polling state");
        }

        return new
        {
            id = "unknown",
            lastPollTimestamp = DateTime.UtcNow.AddMinutes(-15).ToString("O"),
            lastPollStatus = "Unknown",
            loadsFoundCount = 0,
            loadsMissedCount = 0
        };
    }

    private async Task<List<object>> GetRecentErrorsAsync(int top)
    {
        var container = _cosmos.GetContainer(DbName, ErrorLogContainer);
        var query = new QueryDefinition($"SELECT TOP {top} * FROM c ORDER BY c._ts DESC");
        var results = new List<object>();
        using var iter = container.GetItemQueryIterator<dynamic>(query);
        while (iter.HasMoreResults)
        {
            var page = await iter.ReadNextAsync();
            results.AddRange(page.Resource.Cast<object>());
        }
        return results;
    }

    private async Task<List<object>> GetHourlyTrendAsync(DateTime since)
    {
        // Return 24 hourly buckets
        var buckets = Enumerable.Range(0, 24).Select(h => new
        {
            hour = since.AddHours(h).ToString("O"),
            received = 0,
            failed = 0
        }).Cast<object>().ToList();

        // TODO: Query CosmosDB for per-hour aggregates once data volume justifies it
        // For now return the empty buckets — Application Insights provides richer trend data
        return buckets;
    }

    private static async Task<int> ScalarInt(Container container, QueryDefinition query)
    {
        try
        {
            using var iter = container.GetItemQueryIterator<int>(query);
            if (iter.HasMoreResults)
            {
                var page = await iter.ReadNextAsync();
                return page.FirstOrDefault();
            }
        }
        catch { /* container may not exist yet during first deploy */ }
        return 0;
    }
}
