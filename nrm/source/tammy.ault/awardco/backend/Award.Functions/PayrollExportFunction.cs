using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Logging;
using System.Net;

namespace Award.Functions;

public class PayrollExportFunction
{
    private readonly ILogger<PayrollExportFunction> _logger;

    public PayrollExportFunction(ILogger<PayrollExportFunction> logger)
    {
        _logger = logger;
    }

    [Function("PayrollExportTimer")]
    public async Task RunTimer([TimerTrigger("0 0 12 * * 1")] TimerInfo timerInfo) // Monday 6 AM CST = noon UTC
    {
        _logger.LogInformation("Payroll export (scheduled) started at {Time}", DateTime.UtcNow);

        // TODO M5: Call PayrollExportService to export finalized rewards to ADP/UKG

        _logger.LogInformation("Payroll export (scheduled) completed at {Time}", DateTime.UtcNow);
        await Task.CompletedTask;
    }

    [Function("PayrollExportHttp")]
    public async Task<HttpResponseData> RunHttp(
        [HttpTrigger(AuthorizationLevel.Function, "post")] HttpRequestData req)
    {
        _logger.LogInformation("Payroll export (on-demand) started at {Time}", DateTime.UtcNow);

        // TODO M5: Call PayrollExportService

        var response = req.CreateResponse(HttpStatusCode.OK);
        await response.WriteAsJsonAsync(new { status = "completed", timestamp = DateTime.UtcNow });
        return response;
    }
}
