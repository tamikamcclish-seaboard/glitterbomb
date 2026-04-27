using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace Award.Functions;

public class ManagerNotificationFunction
{
    private readonly ILogger<ManagerNotificationFunction> _logger;

    public ManagerNotificationFunction(ILogger<ManagerNotificationFunction> logger)
    {
        _logger = logger;
    }

    [Function("ManagerNotification")]
    public async Task Run([TimerTrigger("0 0 7 * * *")] TimerInfo timerInfo) // 1 AM CST = 7 AM UTC
    {
        _logger.LogInformation("Manager notification started at {Time}", DateTime.UtcNow);

        // TODO M3: Query for recognition events 7 days ahead
        // TODO M3: Send manager notification emails via Graph API
        // TODO M3: Update ManagerNotified flag

        _logger.LogInformation("Manager notification completed at {Time}", DateTime.UtcNow);
        await Task.CompletedTask;
    }
}
