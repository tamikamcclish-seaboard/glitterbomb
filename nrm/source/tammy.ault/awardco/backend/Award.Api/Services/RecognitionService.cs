using Award.Api.Auth;
using Award.Api.Data;
using Award.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Award.Api.Services;

public class RecognitionService : IRecognitionService
{
    private readonly AwardDbContext _db;
    private readonly IEmailService _emailService;
    private readonly ILogger<RecognitionService> _logger;
    private readonly string _tokenSigningKey;

    public RecognitionService(
        AwardDbContext db,
        IEmailService emailService,
        ILogger<RecognitionService> logger,
        IConfiguration configuration)
    {
        _db = db;
        _emailService = emailService;
        _logger = logger;
        _tokenSigningKey = configuration["TokenAuth:SigningKey"]
            ?? "default-dev-signing-key-change-in-production";
    }

    public async Task<RecognitionRunResult> RunDailyRecognitionAsync(DateTime date)
    {
        return await RunRecognitionAsync(date);
    }

    public async Task<RecognitionRunResult> RunManualRecognitionAsync(DateTime date)
    {
        return await RunRecognitionAsync(date);
    }

    private async Task<RecognitionRunResult> RunRecognitionAsync(DateTime date)
    {
        _logger.LogInformation("Running recognition engine for date {Date}", date.ToString("yyyy-MM-dd"));

        var rules = await _db.RecognitionRules.Where(r => r.IsEnabled).ToListAsync();
        var rulesByType = rules.ToDictionary(r => r.EventType);

        var activeEmployees = await _db.Employees
            .Include(e => e.Manager)
            .Where(e => e.IsActive)
            .ToListAsync();

        var rewardSchedules = await _db.RewardSchedules
            .Where(s => s.IsActive)
            .ToDictionaryAsync(s => s.MilestoneYear);

        int birthdays = 0, serviceAnniversaries = 0, milestoneAnniversaries = 0, firstDays = 0;
        int emailsSent = 0, cardsQueued = 0, rewardsCreated = 0;

        foreach (var employee in activeEmployees)
        {
            // Birthday
            if (rulesByType.ContainsKey(EventType.Birthday) &&
                employee.BirthDate.Month == date.Month && employee.BirthDate.Day == date.Day)
            {
                if (!await EventExistsAsync(employee.Id, EventType.Birthday, date))
                {
                    var evt = await CreateRecognitionEventAsync(employee, EventType.Birthday, date, null, null);
                    await DeliverAsync(employee, evt, rulesByType[EventType.Birthday]);
                    birthdays++;
                    if (employee.HasCompanyEmail) emailsSent++; else cardsQueued++;
                }
            }

            // Hire anniversary
            if (employee.HireDate.Month == date.Month && employee.HireDate.Day == date.Day &&
                employee.HireDate.Date < date.Date)
            {
                var years = date.Year - employee.HireDate.Year;

                // Milestone (every 5 years): 5, 10, 15, 20, 25, 30, 35, 40
                if (years > 0 && years % 5 == 0 && rulesByType.ContainsKey(EventType.MilestoneAnniversary))
                {
                    if (!await EventExistsAsync(employee.Id, EventType.MilestoneAnniversary, date))
                    {
                        rewardSchedules.TryGetValue(years, out var schedule);
                        var rewardAmount = schedule?.RewardAmount;
                        var evt = await CreateRecognitionEventAsync(employee, EventType.MilestoneAnniversary, date, years, rewardAmount);

                        if (rewardAmount.HasValue)
                        {
                            await CreateRewardTransactionAsync(employee, evt, rewardAmount.Value);
                            rewardsCreated++;
                        }

                        await DeliverAsync(employee, evt, rulesByType[EventType.MilestoneAnniversary]);
                        milestoneAnniversaries++;
                        if (employee.HasCompanyEmail) emailsSent++; else cardsQueued++;
                    }
                }
                // Regular service anniversary (non-milestone years)
                else if (years > 0 && years % 5 != 0 && rulesByType.ContainsKey(EventType.ServiceAnniversary))
                {
                    if (!await EventExistsAsync(employee.Id, EventType.ServiceAnniversary, date))
                    {
                        var evt = await CreateRecognitionEventAsync(employee, EventType.ServiceAnniversary, date, years, null);
                        await DeliverAsync(employee, evt, rulesByType[EventType.ServiceAnniversary]);
                        serviceAnniversaries++;
                        if (employee.HasCompanyEmail) emailsSent++; else cardsQueued++;
                    }
                }
            }

            // First day (hire date is today)
            if (rulesByType.ContainsKey(EventType.FirstDay) &&
                employee.HireDate.Date == date.Date)
            {
                if (!await EventExistsAsync(employee.Id, EventType.FirstDay, date))
                {
                    var evt = await CreateRecognitionEventAsync(employee, EventType.FirstDay, date, null, null);
                    await DeliverAsync(employee, evt, rulesByType[EventType.FirstDay]);
                    firstDays++;
                    if (employee.HasCompanyEmail) emailsSent++; else cardsQueued++;
                }
            }
        }

        _logger.LogInformation(
            "Recognition complete: {Birthdays} birthdays, {Service} service, {Milestone} milestone, {FirstDay} first days",
            birthdays, serviceAnniversaries, milestoneAnniversaries, firstDays);

        return new RecognitionRunResult(
            birthdays, serviceAnniversaries, milestoneAnniversaries, firstDays,
            emailsSent, cardsQueued, rewardsCreated, null);
    }

    public async Task SendManagerNotificationsAsync(DateTime date, int daysAhead)
    {
        var lookAheadDate = date.AddDays(daysAhead);
        var activeEmployees = await _db.Employees
            .Include(e => e.Manager)
            .Where(e => e.IsActive && e.ManagerId != null && e.Manager!.HasCompanyEmail)
            .ToListAsync();

        foreach (var employee in activeEmployees)
        {
            // Check if any event falls on the look-ahead date
            var hasBirthday = employee.BirthDate.Month == lookAheadDate.Month && employee.BirthDate.Day == lookAheadDate.Day;
            var hasAnniversary = employee.HireDate.Month == lookAheadDate.Month && employee.HireDate.Day == lookAheadDate.Day && employee.HireDate.Date < lookAheadDate.Date;

            if (!hasBirthday && !hasAnniversary) continue;

            // Check for existing events already notified
            var alreadyNotified = await _db.RecognitionEvents
                .AnyAsync(e => e.EmployeeId == employee.Id &&
                               e.EventDate.Date == lookAheadDate.Date &&
                               e.ManagerNotified);

            if (alreadyNotified) continue;

            var eventType = hasBirthday ? EventType.Birthday : EventType.ServiceAnniversary;
            var years = hasAnniversary ? lookAheadDate.Year - employee.HireDate.Year : (int?)null;

            // Create a temporary event for notification (the actual event will be created on the event date)
            var tempEvent = new RecognitionEvent
            {
                EmployeeId = employee.Id,
                EventType = eventType,
                EventDate = lookAheadDate,
                YearsOfService = years
            };

            await _emailService.SendManagerNotificationAsync(employee.Manager!, employee, tempEvent);

            _logger.LogInformation("Sent manager notification for {Employee} ({Event}) to {Manager}",
                employee.FullName, eventType, employee.Manager!.Email);
        }
    }

    private async Task<bool> EventExistsAsync(int employeeId, EventType eventType, DateTime date)
    {
        return await _db.RecognitionEvents
            .AnyAsync(e => e.EmployeeId == employeeId &&
                           e.EventType == eventType &&
                           e.EventDate.Date == date.Date);
    }

    private async Task<RecognitionEvent> CreateRecognitionEventAsync(
        Employee employee, EventType eventType, DateTime date, int? years, decimal? rewardAmount)
    {
        var evt = new RecognitionEvent
        {
            EmployeeId = employee.Id,
            EventType = eventType,
            EventDate = date,
            YearsOfService = years,
            DeliveryMethod = employee.HasCompanyEmail ? DeliveryMethod.Email : DeliveryMethod.PhysicalCard,
            DeliveryStatus = DeliveryStatus.Pending,
            HasMonetaryReward = rewardAmount.HasValue,
            RewardAmount = rewardAmount
        };

        _db.RecognitionEvents.Add(evt);
        await _db.SaveChangesAsync();
        return evt;
    }

    private async Task DeliverAsync(Employee employee, RecognitionEvent evt, RecognitionRule rule)
    {
        if (employee.HasCompanyEmail)
        {
            await _emailService.SendRecognitionEmailAsync(employee, evt, rule);
            evt.DeliveryStatus = DeliveryStatus.Sent;
        }
        else
        {
            var card = new PhysicalCardQueue
            {
                RecognitionEventId = evt.Id,
                EmployeeId = employee.Id,
                CardStatus = CardStatus.Queued
            };
            _db.PhysicalCardQueue.Add(card);
            evt.DeliveryStatus = DeliveryStatus.Queued;
        }

        evt.ProcessedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
    }

    private async Task CreateRewardTransactionAsync(Employee employee, RecognitionEvent evt, decimal amount)
    {
        var tokenExpiryDays = 30;
        var setting = await _db.SystemSettings.FirstOrDefaultAsync(s => s.Key == "TokenExpiryDays");
        if (setting != null && int.TryParse(setting.Value, out var days))
            tokenExpiryDays = days;

        var token = TokenService.GenerateToken(employee.Id, evt.Id, _tokenSigningKey);

        var reward = new RewardTransaction
        {
            RecognitionEventId = evt.Id,
            EmployeeId = employee.Id,
            EmployeeName = employee.FullName,
            AdpEmployeeId = employee.AdpEmployeeId,
            FileNumber = employee.FileNumber,
            MonetaryAmount = amount,
            CostCenter = employee.CostCenter,
            PayGroup = employee.PayGroup,
            Status = RewardStatus.Pending,
            RedemptionToken = token,
            TokenExpiresAt = DateTime.UtcNow.AddDays(tokenExpiryDays)
        };

        _db.RewardTransactions.Add(reward);
        await _db.SaveChangesAsync();
    }
}
