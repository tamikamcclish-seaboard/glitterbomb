using FluentAssertions;
using NSubstitute;
using NSubstitute.ReturnsExtensions;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using StarLog.Api.Repositories;
using StarLog.Api.Services;
using Xunit;

namespace StarLog.Api.Tests.Services;

public class DashboardServiceTests
{
    private readonly ITimeEntryRepository _timeEntryRepo;
    private readonly IUserRepository _userRepo;
    private readonly DashboardService _sut;

    private static readonly DateOnly Monday = new(2026, 3, 23);

    public DashboardServiceTests()
    {
        _timeEntryRepo = Substitute.For<ITimeEntryRepository>();
        _userRepo = Substitute.For<IUserRepository>();
        _sut = new DashboardService(_timeEntryRepo, _userRepo);
    }

    // ── Helpers ──

    private static User CreateUser(int id, string name, UserRole role = UserRole.Resource,
        bool isActive = true, int? managerId = null)
    {
        return new User
        {
            Id = id,
            DisplayName = name,
            Role = role,
            ResourceType = ResourceType.FTE,
            IsActive = isActive,
            ManagerId = managerId
        };
    }

    private static TimeEntry CreateEntryWithLines(int userId, DateOnly weekStart,
        TimeEntryStatus status, decimal totalHours, List<TimeEntryLine>? lines = null)
    {
        return new TimeEntry
        {
            Id = userId * 100,
            UserId = userId,
            WeekStartDate = weekStart,
            Status = status,
            TotalHours = totalHours,
            User = CreateUser(userId, $"User {userId}"),
            Lines = lines ?? new List<TimeEntryLine>()
        };
    }

    private static TimeEntryLine CreateLine(string projectName, TaskCategory category,
        decimal mon, decimal tue, decimal wed, decimal thu, decimal fri)
    {
        var project = new Project { Id = 1, Name = projectName };
        return new TimeEntryLine
        {
            ProjectId = project.Id,
            Project = project,
            TaskItem = new TaskItem { Id = 1, Name = "Task", Category = category, Project = project },
            Monday = mon,
            Tuesday = tue,
            Wednesday = wed,
            Thursday = thu,
            Friday = fri
        };
    }

    // ══════════════════════════════════════════════════
    //  GetPersonalDashboardAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task GetPersonalDashboardAsync_ReturnsCorrectCurrentWeekData()
    {
        // Arrange
        var lines = new List<TimeEntryLine>
        {
            CreateLine("Project A", TaskCategory.Project, 8, 8, 8, 8, 8)
        };
        var entry = CreateEntryWithLines(1, Monday, TimeEntryStatus.Draft, 40, lines);
        _timeEntryRepo.GetByUserAndWeekWithLinesAsync(1, Monday).Returns(entry);
        _timeEntryRepo.GetUserEntriesForDateRangeAsync(1, Arg.Any<DateOnly>(), Monday)
            .Returns(new List<TimeEntry> { entry });

        // Act
        var result = await _sut.GetPersonalDashboardAsync(1, Monday);

        // Assert
        result.CurrentWeekHours.Should().Be(40);
        result.StandardHours.Should().Be(40);
        result.WeekStartDate.Should().Be(Monday);
        result.Status.Should().Be("Draft");
    }

    [Fact]
    public async Task GetPersonalDashboardAsync_CalculatesBreakdownPercentages()
    {
        // Arrange — two projects, 30h + 10h = 40h total
        var lines = new List<TimeEntryLine>
        {
            CreateLine("Project A", TaskCategory.Project, 6, 6, 6, 6, 6),   // 30h
            CreateLine("Project B", TaskCategory.PTO, 2, 2, 2, 2, 2)         // 10h
        };
        var entry = CreateEntryWithLines(1, Monday, TimeEntryStatus.Draft, 40, lines);
        _timeEntryRepo.GetByUserAndWeekWithLinesAsync(1, Monday).Returns(entry);
        _timeEntryRepo.GetUserEntriesForDateRangeAsync(1, Arg.Any<DateOnly>(), Monday)
            .Returns(new List<TimeEntry> { entry });

        // Act
        var result = await _sut.GetPersonalDashboardAsync(1, Monday);

        // Assert
        result.BreakdownByProject.Should().HaveCount(2);
        var projectA = result.BreakdownByProject.First(b => b.Name == "Project A");
        projectA.Hours.Should().Be(30);
        projectA.Percentage.Should().Be(75.0m);

        result.BreakdownByCategory.Should().HaveCount(2);
        var ptoCategory = result.BreakdownByCategory.First(b => b.Name == "PTO");
        ptoCategory.Percentage.Should().Be(25.0m);
    }

    [Fact]
    public async Task GetPersonalDashboardAsync_Returns4WeekTrend()
    {
        // Arrange
        var entry1 = CreateEntryWithLines(1, Monday, TimeEntryStatus.Approved, 40);
        var entry2 = CreateEntryWithLines(1, Monday.AddDays(-7), TimeEntryStatus.Approved, 38);

        _timeEntryRepo.GetByUserAndWeekWithLinesAsync(1, Monday).Returns(entry1);
        _timeEntryRepo.GetUserEntriesForDateRangeAsync(1, Arg.Any<DateOnly>(), Monday)
            .Returns(new List<TimeEntry> { entry1, entry2 });

        // Act
        var result = await _sut.GetPersonalDashboardAsync(1, Monday);

        // Assert
        result.MonthlyTrend.Should().HaveCount(4);
        result.MonthlyTrend.Last().WeekStartDate.Should().Be(Monday);
    }

    [Fact]
    public async Task GetPersonalDashboardAsync_FlagsIsOverThreshold_WhenHoursAtOrAbove45()
    {
        // Arrange
        var lines = new List<TimeEntryLine>
        {
            CreateLine("Project A", TaskCategory.Project, 9, 9, 9, 9, 9) // 45h
        };
        var entry = CreateEntryWithLines(1, Monday, TimeEntryStatus.Draft, 45, lines);
        _timeEntryRepo.GetByUserAndWeekWithLinesAsync(1, Monday).Returns(entry);
        _timeEntryRepo.GetUserEntriesForDateRangeAsync(1, Arg.Any<DateOnly>(), Monday)
            .Returns(new List<TimeEntry> { entry });

        // Act
        var result = await _sut.GetPersonalDashboardAsync(1, Monday);

        // Assert
        result.IsOverThreshold.Should().BeTrue();
    }

    [Fact]
    public async Task GetPersonalDashboardAsync_ReturnsZeros_WhenNoEntryExists()
    {
        // Arrange
        _timeEntryRepo.GetByUserAndWeekWithLinesAsync(1, Monday).ReturnsNull();
        _timeEntryRepo.GetUserEntriesForDateRangeAsync(1, Arg.Any<DateOnly>(), Monday)
            .Returns(new List<TimeEntry>());

        // Act
        var result = await _sut.GetPersonalDashboardAsync(1, Monday);

        // Assert
        result.CurrentWeekHours.Should().Be(0);
        result.IsOverThreshold.Should().BeFalse();
        result.Status.Should().Be("None");
        result.BreakdownByProject.Should().BeEmpty();
        result.BreakdownByCategory.Should().BeEmpty();
        result.MonthlyTrend.Should().HaveCount(4);
        result.MonthlyTrend.Should().OnlyContain(t => t.TotalHours == 0);
    }

    // ══════════════════════════════════════════════════
    //  GetTeamDashboardAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task GetTeamDashboardAsync_ManagerSeesOnlyDirectReports()
    {
        // Arrange
        var directReports = new List<User>
        {
            CreateUser(10, "Report 1", managerId: 1),
            CreateUser(11, "Report 2", managerId: 1)
        };
        _userRepo.GetByManagerIdAsync(1).Returns(directReports);

        var entries = new List<TimeEntry>
        {
            CreateEntryWithLines(10, Monday, TimeEntryStatus.Submitted, 40),
            CreateEntryWithLines(11, Monday, TimeEntryStatus.Draft, 35)
        };
        _timeEntryRepo.GetTeamEntriesForWeekAsync(Arg.Any<List<int>>(), Monday).Returns(entries);

        // Act
        var result = await _sut.GetTeamDashboardAsync(1, UserRole.Manager.ToString(), Monday);

        // Assert
        result.TotalMembers.Should().Be(2);
        result.Members.Should().HaveCount(2);
        await _userRepo.Received(1).GetByManagerIdAsync(1);
        await _userRepo.DidNotReceive().GetAllAsync();
    }

    [Fact]
    public async Task GetTeamDashboardAsync_AdminSeesAll()
    {
        // Arrange
        var allUsers = new List<User>
        {
            CreateUser(1, "Admin", UserRole.Admin),
            CreateUser(10, "User A"),
            CreateUser(11, "User B")
        };
        _userRepo.GetAllAsync().Returns(allUsers);
        _timeEntryRepo.GetTeamEntriesForWeekAsync(Arg.Any<List<int>>(), Monday)
            .Returns(new List<TimeEntry>());

        // Act
        var result = await _sut.GetTeamDashboardAsync(1, UserRole.Admin.ToString(), Monday);

        // Assert
        result.TotalMembers.Should().Be(3);
        await _userRepo.Received(1).GetAllAsync();
        await _userRepo.DidNotReceive().GetByManagerIdAsync(Arg.Any<int>());
    }

    [Fact]
    public async Task GetTeamDashboardAsync_CountsSubmittedMissingApprovedCorrectly()
    {
        // Arrange
        var members = new List<User>
        {
            CreateUser(10, "Submitted User"),
            CreateUser(11, "Approved User"),
            CreateUser(12, "Draft User"),
            CreateUser(13, "No Entry User")
        };
        _userRepo.GetAllAsync().Returns(members);

        var entries = new List<TimeEntry>
        {
            CreateEntryWithLines(10, Monday, TimeEntryStatus.Submitted, 40),
            CreateEntryWithLines(11, Monday, TimeEntryStatus.Approved, 40),
            CreateEntryWithLines(12, Monday, TimeEntryStatus.Draft, 30)
        };
        _timeEntryRepo.GetTeamEntriesForWeekAsync(Arg.Any<List<int>>(), Monday).Returns(entries);

        // Act
        var result = await _sut.GetTeamDashboardAsync(1, UserRole.Admin.ToString(), Monday);

        // Assert
        result.SubmittedCount.Should().Be(1);
        result.ApprovedCount.Should().Be(1);
        result.MissingCount.Should().Be(2); // Draft + No Entry
    }

    [Fact]
    public async Task GetTeamDashboardAsync_IncludesNonSubmitters()
    {
        // Arrange — user 13 has no time entry for the week
        var members = new List<User>
        {
            CreateUser(10, "Submitted User"),
            CreateUser(13, "Non-submitter")
        };
        _userRepo.GetAllAsync().Returns(members);

        var entries = new List<TimeEntry>
        {
            CreateEntryWithLines(10, Monday, TimeEntryStatus.Submitted, 40)
        };
        _timeEntryRepo.GetTeamEntriesForWeekAsync(Arg.Any<List<int>>(), Monday).Returns(entries);

        // Act
        var result = await _sut.GetTeamDashboardAsync(1, UserRole.Admin.ToString(), Monday);

        // Assert
        result.Members.Should().HaveCount(2);
        var nonSubmitter = result.Members.First(m => m.UserId == 13);
        nonSubmitter.Status.Should().Be("None");
        nonSubmitter.TotalHours.Should().Be(0);
        nonSubmitter.HasSubmitted.Should().BeFalse();
    }
}
