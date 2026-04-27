using Award.Api.Data;
using Award.Api.Models;
using Award.Api.Services;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using NSubstitute;

namespace Award.Api.Tests.Services;

public class RecognitionServiceTests : IDisposable
{
    private readonly AwardDbContext _db;
    private readonly IEmailService _emailService;
    private readonly RecognitionService _sut;

    public RecognitionServiceTests()
    {
        var options = new DbContextOptionsBuilder<AwardDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
        _db = new AwardDbContext(options);
        _emailService = Substitute.For<IEmailService>();
        var logger = Substitute.For<ILogger<RecognitionService>>();
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["TokenAuth:SigningKey"] = "test-signing-key-1234567890"
            })
            .Build();

        _sut = new RecognitionService(_db, _emailService, logger, config);

        SeedRulesAndSchedules();
    }

    private void SeedRulesAndSchedules()
    {
        _db.RecognitionRules.AddRange(
            new RecognitionRule { EventType = EventType.Birthday, IsEnabled = true, EmailTemplateSubject = "Happy Birthday {FirstName}!", EmailTemplateBody = "Wishing you a wonderful birthday.", CardTemplateMessage = "Happy Birthday!" },
            new RecognitionRule { EventType = EventType.ServiceAnniversary, IsEnabled = true, EmailTemplateSubject = "Happy Anniversary {FirstName}!", EmailTemplateBody = "Congratulations on {YearsOfService} years.", CardTemplateMessage = "Happy Anniversary!" },
            new RecognitionRule { EventType = EventType.MilestoneAnniversary, IsEnabled = true, EmailTemplateSubject = "Milestone: {YearsOfService} Years!", EmailTemplateBody = "What an achievement — {YearsOfService} years!", CardTemplateMessage = "Thank you for {YearsOfService} years!" },
            new RecognitionRule { EventType = EventType.FirstDay, IsEnabled = true, EmailTemplateSubject = "Welcome {FirstName}!", EmailTemplateBody = "Welcome to the team!", CardTemplateMessage = "Welcome aboard!" }
        );

        _db.RewardSchedules.AddRange(
            new RewardSchedule { MilestoneYear = 5, RewardAmount = 50, IsActive = true },
            new RewardSchedule { MilestoneYear = 10, RewardAmount = 100, IsActive = true },
            new RewardSchedule { MilestoneYear = 15, RewardAmount = 150, IsActive = true },
            new RewardSchedule { MilestoneYear = 20, RewardAmount = 250, IsActive = true }
        );

        _db.SystemSettings.Add(new SystemSetting { Key = "TokenExpiryDays", Value = "30", Description = "Token expiry" });
        _db.SaveChanges();
    }

    private Employee AddEmailEmployee(string first, string last, DateTime birthDate, DateTime hireDate, string costCenter = "KC")
    {
        var emp = new Employee
        {
            AdpEmployeeId = $"ADP{Guid.NewGuid():N}".Substring(0, 10),
            FileNumber = $"F{Guid.NewGuid():N}".Substring(0, 8),
            FirstName = first, LastName = last,
            Email = $"{first.ToLower()}.{last.ToLower()}@seaboardfoods.com",
            BirthDate = birthDate, HireDate = hireDate,
            CostCenter = costCenter, PayGroup = "Salaried",
            HasCompanyEmail = true, IsActive = true
        };
        _db.Employees.Add(emp);
        _db.SaveChanges();
        return emp;
    }

    private Employee AddProductionWorker(string first, string last, DateTime birthDate, DateTime hireDate, string costCenter = "Plant Ops")
    {
        var emp = new Employee
        {
            AdpEmployeeId = $"ADP{Guid.NewGuid():N}".Substring(0, 10),
            FileNumber = $"F{Guid.NewGuid():N}".Substring(0, 8),
            FirstName = first, LastName = last,
            Email = null,
            BirthDate = birthDate, HireDate = hireDate,
            CostCenter = costCenter, PayGroup = "Hourly",
            HasCompanyEmail = false, IsActive = true
        };
        _db.Employees.Add(emp);
        _db.SaveChanges();
        return emp;
    }

    [Fact]
    public async Task DetectsBirthday_ForEmailEmployee()
    {
        var today = new DateTime(2026, 7, 20);
        AddEmailEmployee("Jane", "Smith", new DateTime(1985, 7, 20), new DateTime(2015, 1, 10));

        var result = await _sut.RunDailyRecognitionAsync(today);

        result.BirthdaysDetected.Should().Be(1);
        result.EmailsSent.Should().Be(1);
        await _emailService.Received(1).SendRecognitionEmailAsync(
            Arg.Any<Employee>(), Arg.Any<RecognitionEvent>(), Arg.Any<RecognitionRule>());
    }

    [Fact]
    public async Task DetectsBirthday_ForProductionWorker_QueuesCard()
    {
        var today = new DateTime(2026, 7, 20);
        AddProductionWorker("Carlos", "Martinez", new DateTime(1990, 7, 20), new DateTime(2020, 1, 5));

        var result = await _sut.RunDailyRecognitionAsync(today);

        result.BirthdaysDetected.Should().Be(1);
        result.CardsQueued.Should().Be(1);

        var cards = await _db.PhysicalCardQueue.ToListAsync();
        cards.Should().ContainSingle();
        cards[0].CardStatus.Should().Be(CardStatus.Queued);
    }

    [Fact]
    public async Task DetectsServiceAnniversary_NonMilestone()
    {
        var today = new DateTime(2026, 3, 15);
        AddEmailEmployee("Maria", "Garcia", new DateTime(1988, 11, 5), new DateTime(2023, 3, 15)); // 3 years

        var result = await _sut.RunDailyRecognitionAsync(today);

        result.ServiceAnniversariesDetected.Should().Be(1);
        result.RewardsCreated.Should().Be(0); // No reward for non-milestone
    }

    [Fact]
    public async Task DetectsMilestoneAnniversary_FiveYears_CreatesReward()
    {
        var today = new DateTime(2026, 6, 1);
        AddEmailEmployee("John", "Doe", new DateTime(1990, 1, 1), new DateTime(2021, 6, 1)); // 5 years

        var result = await _sut.RunDailyRecognitionAsync(today);

        result.MilestoneAnniversariesDetected.Should().Be(1);
        result.RewardsCreated.Should().Be(1);

        var reward = await _db.RewardTransactions.SingleAsync();
        reward.MonetaryAmount.Should().Be(50m); // 5-year schedule = $50
        reward.Status.Should().Be(RewardStatus.Pending);
        reward.RedemptionToken.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public async Task DetectsMilestoneAnniversary_TenYears_HigherReward()
    {
        var today = new DateTime(2026, 9, 10);
        AddEmailEmployee("Sara", "Wilson", new DateTime(1985, 5, 5), new DateTime(2016, 9, 10)); // 10 years

        var result = await _sut.RunDailyRecognitionAsync(today);

        result.MilestoneAnniversariesDetected.Should().Be(1);
        var reward = await _db.RewardTransactions.SingleAsync();
        reward.MonetaryAmount.Should().Be(100m); // 10-year schedule = $100
    }

    [Fact]
    public async Task DetectsFirstDay()
    {
        var today = new DateTime(2026, 4, 10);
        AddEmailEmployee("New", "Hire", new DateTime(2000, 1, 1), today);

        var result = await _sut.RunDailyRecognitionAsync(today);

        result.FirstDaysDetected.Should().Be(1);
    }

    [Fact]
    public async Task SkipsInactiveEmployees()
    {
        var today = new DateTime(2026, 7, 20);
        var emp = AddEmailEmployee("Inactive", "Person", new DateTime(1985, 7, 20), new DateTime(2015, 1, 10));
        emp.IsActive = false;
        await _db.SaveChangesAsync();

        var result = await _sut.RunDailyRecognitionAsync(today);

        result.TotalEvents.Should().Be(0);
    }

    [Fact]
    public async Task NoDuplicateEvents_OnRerun()
    {
        var today = new DateTime(2026, 7, 20);
        AddEmailEmployee("Jane", "Smith", new DateTime(1985, 7, 20), new DateTime(2015, 1, 10));

        await _sut.RunDailyRecognitionAsync(today);
        var result = await _sut.RunDailyRecognitionAsync(today);

        result.BirthdaysDetected.Should().Be(0); // Already created on first run
    }

    [Fact]
    public async Task MultipleEventsForDifferentEmployees()
    {
        var today = new DateTime(2026, 5, 15);
        AddEmailEmployee("Alice", "One", new DateTime(1990, 5, 15), new DateTime(2020, 1, 1));
        AddProductionWorker("Bob", "Two", new DateTime(1985, 5, 15), new DateTime(2019, 1, 1));

        var result = await _sut.RunDailyRecognitionAsync(today);

        result.BirthdaysDetected.Should().Be(2);
        result.EmailsSent.Should().Be(1);
        result.CardsQueued.Should().Be(1);
    }

    [Fact]
    public async Task EmployeeGets_Birthday_And_Anniversary_OnSameDay()
    {
        var today = new DateTime(2026, 3, 15);
        // Birthday on March 15, hired March 15, 2023 (3-year non-milestone)
        AddEmailEmployee("Lucky", "Person", new DateTime(1990, 3, 15), new DateTime(2023, 3, 15));

        var result = await _sut.RunDailyRecognitionAsync(today);

        result.BirthdaysDetected.Should().Be(1);
        result.ServiceAnniversariesDetected.Should().Be(1);
        result.TotalEvents.Should().Be(2);
    }

    [Fact]
    public async Task DisabledRule_SkipsEventType()
    {
        var birthdayRule = await _db.RecognitionRules.SingleAsync(r => r.EventType == EventType.Birthday);
        birthdayRule.IsEnabled = false;
        await _db.SaveChangesAsync();

        var today = new DateTime(2026, 7, 20);
        AddEmailEmployee("Jane", "Smith", new DateTime(1985, 7, 20), new DateTime(2015, 1, 10));

        var result = await _sut.RunDailyRecognitionAsync(today);

        result.BirthdaysDetected.Should().Be(0);
    }

    [Fact]
    public async Task TokenHasExpiry_FromSystemSetting()
    {
        var today = new DateTime(2026, 6, 1);
        AddEmailEmployee("John", "Doe", new DateTime(1990, 1, 1), new DateTime(2021, 6, 1)); // 5-year milestone

        await _sut.RunDailyRecognitionAsync(today);

        var reward = await _db.RewardTransactions.SingleAsync();
        reward.TokenExpiresAt.Should().BeCloseTo(DateTime.UtcNow.AddDays(30), TimeSpan.FromMinutes(5));
    }

    public void Dispose()
    {
        _db.Dispose();
    }
}
