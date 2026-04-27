using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Microsoft.Graph;
using Microsoft.Graph.Models;
using Microsoft.Graph.Users.Item.SendMail;
using StarLog.Api.Data;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using EmailSettings = StarLog.Functions.Configuration.EmailSettings;
using User = StarLog.Api.Models.User;

namespace StarLog.Functions.Services;

public class EmailReminderService : IEmailReminderService
{
    private readonly StarLogDbContext _db;
    private readonly GraphServiceClient _graphClient;
    private readonly EmailSettings _emailSettings;
    private readonly ILogger<EmailReminderService> _logger;

    public EmailReminderService(
        StarLogDbContext db,
        GraphServiceClient graphClient,
        IOptions<EmailSettings> emailSettings,
        ILogger<EmailReminderService> logger)
    {
        _db = db;
        _graphClient = graphClient;
        _emailSettings = emailSettings.Value;
        _logger = logger;
    }

    public async Task SendWeeklyRemindersAsync(CancellationToken cancellationToken = default)
    {
        var priorWeekStart = GetPriorWeekMonday();

        _logger.LogInformation(
            "Starting weekly reminder check for week of {WeekStartDate}", priorWeekStart);

        var usersWithoutSubmittedTime = await GetUsersWithoutSubmittedTimeAsync(priorWeekStart, cancellationToken);

        _logger.LogInformation(
            "Found {Count} users without submitted time for week of {WeekStartDate}",
            usersWithoutSubmittedTime.Count, priorWeekStart);

        foreach (var user in usersWithoutSubmittedTime)
        {
            await SendResourceReminderAsync(user, priorWeekStart, cancellationToken);

            if (user.Manager is not null)
            {
                await SendManagerNotificationAsync(user, user.Manager, priorWeekStart, cancellationToken);
            }
            else
            {
                _logger.LogWarning(
                    "User {UserId} ({DisplayName}) has no manager assigned; skipping manager notification",
                    user.Id, user.DisplayName);
            }
        }

        await _db.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Weekly reminder processing complete for week of {WeekStartDate}", priorWeekStart);
    }

    private static DateOnly GetPriorWeekMonday()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        // Today should be Monday (timer fires on Monday). Prior week Monday = today - 7.
        var priorMonday = today.AddDays(-7);
        return priorMonday;
    }

    private async Task<List<User>> GetUsersWithoutSubmittedTimeAsync(
        DateOnly weekStartDate, CancellationToken cancellationToken)
    {
        // Active users who have NO time entry for the week, or whose entry is still Draft
        var usersWithSubmittedOrApproved = await _db.TimeEntries
            .Where(te => te.WeekStartDate == weekStartDate
                         && (te.Status == TimeEntryStatus.Submitted || te.Status == TimeEntryStatus.Approved))
            .Select(te => te.UserId)
            .Distinct()
            .ToListAsync(cancellationToken);

        var usersNeedingReminder = await _db.Users
            .Include(u => u.Manager)
            .Where(u => u.IsActive && !usersWithSubmittedOrApproved.Contains(u.Id))
            .ToListAsync(cancellationToken);

        return usersNeedingReminder;
    }

    private async Task SendResourceReminderAsync(
        User user, DateOnly weekStartDate, CancellationToken cancellationToken)
    {
        var subject = $"Time Entry Reminder - Week of {weekStartDate:MMMM d, yyyy}";
        var body = $"Hi {user.DisplayName},\n\n"
                   + $"Your time entry for the week of {weekStartDate:MMMM d, yyyy} has not been submitted. "
                   + "Please submit by Monday at noon CST.\n\n"
                   + "Thank you,\nStarLog";

        var success = await SendEmailAsync(user.Email, user.DisplayName, subject, body, cancellationToken);

        _db.EmailLogs.Add(new EmailLog
        {
            UserId = user.Id,
            WeekStartDate = weekStartDate,
            SentAt = DateTime.UtcNow,
            EmailType = EmailType.Reminder,
            Success = success
        });

        _logger.LogInformation(
            "Resource reminder {Result} for user {UserId} ({Email}) for week {WeekStartDate}",
            success ? "sent" : "failed", user.Id, user.Email, weekStartDate);
    }

    private async Task SendManagerNotificationAsync(
        User resource, User manager, DateOnly weekStartDate, CancellationToken cancellationToken)
    {
        var subject = $"Time Entry Missing - {resource.DisplayName} - Week of {weekStartDate:MMMM d, yyyy}";
        var body = $"Hi {manager.DisplayName},\n\n"
                   + $"{resource.DisplayName} has not submitted time for the week of {weekStartDate:MMMM d, yyyy}.\n\n"
                   + "Thank you,\nStarLog";

        var success = await SendEmailAsync(manager.Email, manager.DisplayName, subject, body, cancellationToken);

        _db.EmailLogs.Add(new EmailLog
        {
            UserId = resource.Id,
            WeekStartDate = weekStartDate,
            SentAt = DateTime.UtcNow,
            EmailType = EmailType.ManagerNotification,
            Success = success
        });

        _logger.LogInformation(
            "Manager notification {Result} for resource {ResourceId} to manager {ManagerId} ({ManagerEmail}) for week {WeekStartDate}",
            success ? "sent" : "failed", resource.Id, manager.Id, manager.Email, weekStartDate);
    }

    private async Task<bool> SendEmailAsync(
        string recipientEmail, string recipientName, string subject, string body,
        CancellationToken cancellationToken)
    {
        try
        {
            var message = new Message
            {
                Subject = subject,
                Body = new ItemBody
                {
                    ContentType = BodyType.Text,
                    Content = body
                },
                ToRecipients = new List<Recipient>
                {
                    new()
                    {
                        EmailAddress = new EmailAddress
                        {
                            Address = recipientEmail,
                            Name = recipientName
                        }
                    }
                }
            };

            var requestBody = new SendMailPostRequestBody
            {
                Message = message,
                SaveToSentItems = false
            };

            await _graphClient.Users[_emailSettings.SenderEmail]
                .SendMail
                .PostAsync(requestBody, cancellationToken: cancellationToken);

            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to send email to {RecipientEmail}. Subject: {Subject}",
                recipientEmail, subject);
            return false;
        }
    }
}
