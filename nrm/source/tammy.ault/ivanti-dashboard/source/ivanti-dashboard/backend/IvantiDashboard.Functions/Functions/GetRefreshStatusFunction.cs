using System.Net;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using IvantiDashboard.Functions.Services;

namespace IvantiDashboard.Functions.Functions;

public class GetRefreshStatusFunction
{
    private readonly IBlobCacheService _cacheService;

    public GetRefreshStatusFunction(IBlobCacheService cacheService)
    {
        _cacheService = cacheService;
    }

    [Function("GetRefreshStatus")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "refresh-status")] HttpRequestData req,
        CancellationToken ct)
    {
        var status = await _cacheService.ReadRefreshStatusAsync(ct);

        if (status is not null)
        {
            var response = req.CreateResponse(HttpStatusCode.OK);
            await response.WriteAsJsonAsync(status, ct);
            return response;
        }

        var defaultResponse = req.CreateResponse(HttpStatusCode.OK);
        await defaultResponse.WriteAsJsonAsync(
            new { lastRefresh = (DateTimeOffset?)null, status = "none", nextScheduled = "Pending first refresh" }, ct);
        return defaultResponse;
    }
}
