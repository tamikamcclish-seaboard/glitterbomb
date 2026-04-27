using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using StarLog.Functions.Services;

namespace StarLog.Functions.Functions;

public class WeeklyReminderFunction
{
    private readonly IEmailReminderService _emailReminderService;
    private readonly ILogger<WeeklyReminderFunction> _logger;

    public WeeklyReminderFunction(
        IEmailReminderService emailReminderService,
        ILogger<WeeklyReminderFunction> logger)
    {
        _emailReminderService = emailReminderService;
        _logger = logger;
    }

    /// <summary>
    /// Fires every Monday at 18:00 UTC (noon CST) to remind users who haven't submitted time.
    /// CRON: sec min hour day month dayOfWeek → 0 0 18 * * 1
    /// </summary>
    [Function("WeeklyReminder")]
    public async Task RunAsync(
        [TimerTrigger("0 0 18 * * 1")] TimerInfo timerInfo,
        CancellationToken cancellationToken)
    {
        _logger.LogInformation(
            "WeeklyReminder function triggered at {UtcNow}. Next scheduled: {Next}",
            DateTime.UtcNow,
            timerInfo.ScheduleStatus?.Next);

        try
        {
            await _emailReminderService.SendWeeklyRemindersAsync(cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "WeeklyReminder function failed");
            throw;
        }

        _logger.LogInformation("WeeklyReminder function completed successfully");
    }
}
