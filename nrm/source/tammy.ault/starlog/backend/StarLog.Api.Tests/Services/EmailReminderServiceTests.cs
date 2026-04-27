using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Microsoft.Graph;
using Microsoft.Kiota.Abstractions;
using Microsoft.Kiota.Abstractions.Serialization;
using NSubstitute;
using StarLog.Api.Data;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using StarLog.Functions.Configuration;
using StarLog.Functions.Services;
using Xunit;

namespace StarLog.Api.Tests.Services;

public class EmailReminderServiceTests : IDisposable
{
    private readonly StarLogDbContext _db;
    private readonly IRequestAdapter _mockAdapter;
    private readonly GraphServiceClient _graphClient;
    private readonly ILogger<EmailReminderService> _logger;
    private readonly EmailReminderService _sut;

    private static DateOnly PriorWeekMonday => DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-7);

    public EmailReminderServiceTests()
    {
        var options = new DbContextOptionsBuilder<StarLogDbContext>()
            .UseInMemoryDatabase($"StarLogTest_{Guid.NewGuid()}")
            .Options;
        _db = new StarLogDbContext(options);

        _mockAdapter = Substitute.For<IRequestAdapter>();
        SetupSerializationFactory(_mockAdapter);
        _graphClient = new GraphServiceClient(_mockAdapter);

        var emailSettings = Options.Create(new EmailSettings { SenderEmail = "noreply@starlog.com" });
        _logger = Substitute.For<ILogger<EmailReminderService>>();

        _sut = new EmailReminderService(_db, _graphClient, emailSettings, _logger);
    }

    private static void SetupSerializationFactory(IRequestAdapter adapter)
    {
        var writerFactory = Substitute.For<ISerializationWriterFactory>();
        var writer = Substitute.For<ISerializationWriter>();
        writerFactory.GetSerializationWriter(Arg.Any<string>()).Returns(writer);
        writerFactory.ValidContentType.Returns("application/json");
        adapter.SerializationWriterFactory.Returns(writerFactory);
    }

    public void Dispose() => _db.Dispose();

    // ── Helpers ──

    private static User CreateUser(int id, string name, string email,
        bool isActive = true, int? managerId = null)
    {
        return new User
        {
            Id = id,
            EntraObjectId = Guid.NewGuid().ToString(),
            Email = email,
            DisplayName = name,
            ResourceType = ResourceType.FTE,
            Role = UserRole.Resource,
            IsActive = isActive,
            ManagerId = managerId
        };
    }

    private async Task SeedUsersAsync(params User[] users)
    {
        _db.Users.AddRange(users);
        await _db.SaveChangesAsync();
    }

    private async Task SeedTimeEntryAsync(int userId, DateOnly weekStart, TimeEntryStatus status)
    {
        _db.TimeEntries.Add(new TimeEntry
        {
            UserId = userId,
            WeekStartDate = weekStart,
            Status = status,
            TotalHours = 40
        });
        await _db.SaveChangesAsync();
    }

    // ══════════════════════════════════════════════════
    //  SendWeeklyRemindersAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task SendWeeklyRemindersAsync_IdentifiesUsersWithoutSubmittedTime()
    {
        // Arrange — User1 has no entry, User2 has Draft, User3 has Submitted
        var user1 = CreateUser(100, "No Entry", "noentry@test.com");
        var user2 = CreateUser(101, "Draft User", "draft@test.com");
        var user3 = CreateUser(102, "Submitted User", "submitted@test.com");
        await SeedUsersAsync(user1, user2, user3);

        await SeedTimeEntryAsync(101, PriorWeekMonday, TimeEntryStatus.Draft);
        await SeedTimeEntryAsync(102, PriorWeekMonday, TimeEntryStatus.Submitted);

        // Act
        await _sut.SendWeeklyRemindersAsync();

        // Assert — only User1 and User2 get reminders (Draft or no entry)
        var logs = await _db.EmailLogs.ToListAsync();
        logs.Should().HaveCount(2);
        logs.Should().OnlyContain(l => l.UserId == 100 || l.UserId == 101);
    }

    [Fact]
    public async Task SendWeeklyRemindersAsync_SendsEmailToResourceAndManager()
    {
        // Arrange — manager has submitted time (won't get own reminder)
        var manager = CreateUser(200, "Manager", "manager@test.com");
        var resource = CreateUser(201, "Resource", "resource@test.com", managerId: 200);
        await SeedUsersAsync(manager, resource);
        await SeedTimeEntryAsync(200, PriorWeekMonday, TimeEntryStatus.Submitted);

        // Act
        await _sut.SendWeeklyRemindersAsync();

        // Assert — resource gets both Reminder and ManagerNotification
        var logs = await _db.EmailLogs.Where(l => l.UserId == 201).ToListAsync();
        logs.Should().HaveCount(2);
        logs.Should().Contain(l => l.EmailType == EmailType.Reminder);
        logs.Should().Contain(l => l.EmailType == EmailType.ManagerNotification);
    }

    [Fact]
    public async Task SendWeeklyRemindersAsync_SkipsManagerNotification_WhenNoManager()
    {
        // Arrange — user with no manager
        var user = CreateUser(300, "Solo User", "solo@test.com");
        await SeedUsersAsync(user);

        // Act
        await _sut.SendWeeklyRemindersAsync();

        // Assert — only Reminder, no ManagerNotification
        var logs = await _db.EmailLogs.ToListAsync();
        logs.Should().ContainSingle(l => l.UserId == 300 && l.EmailType == EmailType.Reminder);
        logs.Should().NotContain(l => l.EmailType == EmailType.ManagerNotification);
    }

    [Fact]
    public async Task SendWeeklyRemindersAsync_LogsSuccessfulEmails()
    {
        // Arrange — default adapter returns success
        var user = CreateUser(400, "Success User", "success@test.com");
        await SeedUsersAsync(user);

        // Act
        await _sut.SendWeeklyRemindersAsync();

        // Assert — all email logs marked as successful
        var logs = await _db.EmailLogs.ToListAsync();
        logs.Should().NotBeEmpty();
        logs.Should().OnlyContain(l => l.Success);
    }

    [Fact]
    public async Task SendWeeklyRemindersAsync_ContinuesOnGraphApiFailure()
    {
        // Arrange — make Graph API throw for all sends
        _mockAdapter.SendNoContentAsync(
                Arg.Any<RequestInformation>(),
                Arg.Any<Dictionary<string, ParsableFactory<IParsable>>>(),
                Arg.Any<CancellationToken>())
            .Returns(Task.FromException(new Exception("Graph API error")));

        var user1 = CreateUser(500, "User A", "a@test.com");
        var user2 = CreateUser(501, "User B", "b@test.com");
        await SeedUsersAsync(user1, user2);

        // Act — should NOT throw despite Graph failures
        await _sut.SendWeeklyRemindersAsync();

        // Assert — both users processed, all marked as failed
        var logs = await _db.EmailLogs.ToListAsync();
        logs.Should().Contain(l => l.UserId == 500);
        logs.Should().Contain(l => l.UserId == 501);
        logs.Should().OnlyContain(l => !l.Success);
    }

    [Fact]
    public async Task SendWeeklyRemindersAsync_SkipsUsersWithSubmittedOrApprovedEntries()
    {
        // Arrange — both users have submitted/approved time entries
        var user1 = CreateUser(600, "Submitted", "submitted@test.com");
        var user2 = CreateUser(601, "Approved", "approved@test.com");
        await SeedUsersAsync(user1, user2);

        await SeedTimeEntryAsync(600, PriorWeekMonday, TimeEntryStatus.Submitted);
        await SeedTimeEntryAsync(601, PriorWeekMonday, TimeEntryStatus.Approved);

        // Act
        await _sut.SendWeeklyRemindersAsync();

        // Assert — no emails sent
        var logs = await _db.EmailLogs.ToListAsync();
        logs.Should().BeEmpty();
    }
}
