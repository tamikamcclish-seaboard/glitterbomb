using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;
using System.Net;

namespace Award.Functions;

public class AdpSyncFunction
{
    private readonly ILogger<AdpSyncFunction> _logger;

    public AdpSyncFunction(ILogger<AdpSyncFunction> logger)
    {
        _logger = logger;
    }

    [Function("AdpSyncTimer")]
    public async Task RunTimer([TimerTrigger("0 0 8 * * *")] TimerInfo timerInfo) // 2 AM CST = 8 AM UTC
    {
        _logger.LogInformation("ADP sync (scheduled) started at {Time}", DateTime.UtcNow);

        // TODO M2: Call AdpSyncService to pull employee data from ADP HRIS
        // TODO M2: Upsert employees, log to IntegrationLogs

        _logger.LogInformation("ADP sync (scheduled) completed at {Time}", DateTime.UtcNow);
        await Task.CompletedTask;
    }

    [Function("AdpSyncHttp")]
    public async Task<HttpResponseData> RunHttp(
        [HttpTrigger(AuthorizationLevel.Function, "post")] HttpRequestData req)
    {
        _logger.LogInformation("ADP sync (on-demand) started at {Time}", DateTime.UtcNow);

        // TODO M2: Call AdpSyncService

        var response = req.CreateResponse(HttpStatusCode.OK);
        await response.WriteAsJsonAsync(new { status = "completed", timestamp = DateTime.UtcNow });
        return response;
    }
}
