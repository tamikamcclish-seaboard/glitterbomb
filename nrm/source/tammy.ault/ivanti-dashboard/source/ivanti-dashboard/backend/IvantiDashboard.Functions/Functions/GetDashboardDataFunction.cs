using System.Net;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using IvantiDashboard.Functions.Services;

namespace IvantiDashboard.Functions.Functions;

public class GetDashboardDataFunction
{
    private readonly IBlobCacheService _cacheService;

    public GetDashboardDataFunction(IBlobCacheService cacheService)
    {
        _cacheService = cacheService;
    }

    [Function("GetDashboardData")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "dashboard")] HttpRequestData req,
        CancellationToken ct)
    {
        var data = await _cacheService.ReadDashboardDataAsync(ct);

        if (data is not null)
        {
            var response = req.CreateResponse(HttpStatusCode.OK);
            await response.WriteAsJsonAsync(data, ct);
            return response;
        }

        var errorResponse = req.CreateResponse(HttpStatusCode.ServiceUnavailable);
        await errorResponse.WriteAsJsonAsync(
            new { error = "Data not yet available. First refresh has not completed." }, ct);
        return errorResponse;
    }
}
