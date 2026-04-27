namespace StarLog.Functions.Services;

public interface IEmailReminderService
{
    Task SendWeeklyRemindersAsync(CancellationToken cancellationToken = default);
}
