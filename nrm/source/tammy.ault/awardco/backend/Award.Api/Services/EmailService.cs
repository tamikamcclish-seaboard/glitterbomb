using Award.Api.Data;
using Award.Api.Models;
using Microsoft.Extensions.Logging;

namespace Award.Api.Services;

public class EmailService : IEmailService
{
    private readonly AwardDbContext _db;
    private readonly ILogger<EmailService> _logger;

    public EmailService(AwardDbContext db, ILogger<EmailService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task SendRecognitionEmailAsync(Employee employee, RecognitionEvent recognitionEvent, RecognitionRule rule)
    {
        if (string.IsNullOrEmpty(employee.Email))
        {
            _logger.LogWarning("Cannot send recognition email to employee {Id} — no email address", employee.Id);
            return;
        }

        var subject = RenderTemplate(rule.EmailTemplateSubject, employee, recognitionEvent);
        var body = RenderTemplate(rule.EmailTemplateBody, employee, recognitionEvent);

        var emailLog = new EmailLog
        {
            RecognitionEventId = recognitionEvent.Id,
            RecipientEmail = employee.Email,
            RecipientType = RecipientType.Employee,
            EmailType = EmailType.Recognition,
            Subject = subject,
            Status = EmailStatus.Queued
        };
        _db.EmailLogs.Add(emailLog);

        try
        {
            // TODO: Replace with Microsoft Graph SDK call
            // await _graphClient.Users[senderEmail].SendMail.PostAsync(...)
            _logger.LogInformation("Sending recognition email to {Email} for {EventType}", employee.Email, recognitionEvent.EventType);

            emailLog.Status = EmailStatus.Sent;
            emailLog.SentAt = DateTime.UtcNow;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send recognition email to {Email}", employee.Email);
            emailLog.Status = EmailStatus.Failed;
            emailLog.ErrorMessage = ex.Message;
        }

        await _db.SaveChangesAsync();
    }

    public async Task SendManagerNotificationAsync(Employee manager, Employee employee, RecognitionEvent recognitionEvent)
    {
        if (string.IsNullOrEmpty(manager.Email))
        {
            _logger.LogWarning("Cannot send manager notification to manager {Id} — no email address", manager.Id);
            return;
        }

        var subject = $"Upcoming recognition: {employee.FullName} — {recognitionEvent.EventType}";
        var body = $"Hello {manager.FirstName},\n\n{employee.FullName} has an upcoming {recognitionEvent.EventType} on {recognitionEvent.EventDate:MMMM d, yyyy}.\n\nPlease plan accordingly.";

        var emailLog = new EmailLog
        {
            RecognitionEventId = recognitionEvent.Id,
            RecipientEmail = manager.Email,
            RecipientType = RecipientType.Manager,
            EmailType = EmailType.ManagerNotification,
            Subject = subject,
            Status = EmailStatus.Queued
        };
        _db.EmailLogs.Add(emailLog);

        try
        {
            _logger.LogInformation("Sending manager notification to {Email} about {Employee}", manager.Email, employee.FullName);

            emailLog.Status = EmailStatus.Sent;
            emailLog.SentAt = DateTime.UtcNow;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send manager notification to {Email}", manager.Email);
            emailLog.Status = EmailStatus.Failed;
            emailLog.ErrorMessage = ex.Message;
        }

        await _db.SaveChangesAsync();
    }

    public async Task SendRewardConfirmationEmailAsync(Employee employee, RewardTransaction reward)
    {
        if (string.IsNullOrEmpty(employee.Email))
            return;

        var emailLog = new EmailLog
        {
            RecipientEmail = employee.Email,
            RecipientType = RecipientType.Employee,
            EmailType = EmailType.RewardConfirmation,
            Subject = $"Your reward selection has been confirmed — {reward.GiftType}",
            Status = EmailStatus.Queued
        };
        _db.EmailLogs.Add(emailLog);

        try
        {
            _logger.LogInformation("Sending reward confirmation to {Email}", employee.Email);
            emailLog.Status = EmailStatus.Sent;
            emailLog.SentAt = DateTime.UtcNow;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send reward confirmation to {Email}", employee.Email);
            emailLog.Status = EmailStatus.Failed;
            emailLog.ErrorMessage = ex.Message;
        }

        await _db.SaveChangesAsync();
    }

    private static string RenderTemplate(string template, Employee employee, RecognitionEvent evt)
    {
        return template
            .Replace("{FirstName}", employee.FirstName)
            .Replace("{LastName}", employee.LastName)
            .Replace("{FullName}", employee.FullName)
            .Replace("{EventDate}", evt.EventDate.ToString("MMMM d, yyyy"))
            .Replace("{YearsOfService}", evt.YearsOfService?.ToString() ?? "")
            .Replace("{EventType}", evt.EventType.ToString());
    }
}
