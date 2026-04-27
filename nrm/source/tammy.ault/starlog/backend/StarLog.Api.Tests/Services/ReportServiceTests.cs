using FluentAssertions;
using NSubstitute;
using StarLog.Api.DTOs.Reports;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using StarLog.Api.Repositories;
using StarLog.Api.Services;
using Xunit;

namespace StarLog.Api.Tests.Services;

public class ReportServiceTests
{
    private readonly IReportRepository _reportRepo;
    private readonly IProjectRepository _projectRepo;
    private readonly ReportService _sut;

    private static readonly DateOnly Monday = new(2026, 3, 23);

    public ReportServiceTests()
    {
        _reportRepo = Substitute.For<IReportRepository>();
        _projectRepo = Substitute.For<IProjectRepository>();
        _projectRepo.GetActualHoursByProjectAsync()
            .Returns(new Dictionary<int, decimal>());
        _projectRepo.GetAllAsync(Arg.Any<bool>())
            .Returns(new List<Project>());
        _sut = new ReportService(_reportRepo, _projectRepo);
    }

    // ── Helpers ──

    private static User CreateUser(int id, string name, UserRole role = UserRole.Resource,
        ResourceType resourceType = ResourceType.FTE, User? manager = null)
    {
        return new User
        {
            Id = id,
            DisplayName = name,
            Role = role,
            ResourceType = resourceType,
            Manager = manager
        };
    }

    private static TimeEntry CreateEntry(int id, int userId, DateOnly weekStart,
        TimeEntryStatus status, decimal totalHours, User? user = null)
    {
        return new TimeEntry
        {
            Id = id,
            UserId = userId,
            WeekStartDate = weekStart,
            Status = status,
            TotalHours = totalHours,
            User = user ?? CreateUser(userId, $"User {userId}")
        };
    }

    private static TimeEntryLine CreateLine(TimeEntry entry, string projectName,
        string taskName, TaskCategory category, decimal mon, decimal tue, decimal wed,
        decimal thu, decimal fri)
    {
        var project = new Project { Id = 1, Name = projectName };
        return new TimeEntryLine
        {
            TimeEntryId = entry.Id,
            TimeEntry = entry,
            ProjectId = project.Id,
            Project = project,
            TaskItem = new TaskItem { Id = 1, Name = taskName, Category = category, Project = project },
            Monday = mon,
            Tuesday = tue,
            Wednesday = wed,
            Thursday = thu,
            Friday = fri
        };
    }

    private static ReportFilterDto CreateFilter(DateOnly? startDate = null, DateOnly? endDate = null,
        int page = 1, int pageSize = 25, string sortBy = "WeekStartDate", string sortDirection = "desc")
    {
        return new ReportFilterDto
        {
            StartDate = startDate,
            EndDate = endDate,
            Page = page,
            PageSize = pageSize,
            SortBy = sortBy,
            SortDirection = sortDirection
        };
    }

    // ══════════════════════════════════════════════════
    //  GetByResourceReportAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task GetByResourceReportAsync_ReturnsFilteredResults()
    {
        // Arrange
        var user = CreateUser(1, "Alice", UserRole.Resource);
        var entry = CreateEntry(10, 1, Monday, TimeEntryStatus.Submitted, 40, user);
        var lines = new List<TimeEntryLine>
        {
            CreateLine(entry, "Project X", "Dev Task", TaskCategory.Project, 8, 8, 8, 8, 8)
        };
        _reportRepo.GetFilteredTimeEntryLinesAsync(Arg.Any<ReportFilterDto>(), Arg.Any<List<int>?>())
            .Returns(lines);

        var filter = CreateFilter();

        // Act
        var result = await _sut.GetByResourceReportAsync(filter, null);

        // Assert
        result.Items.Should().HaveCount(1);
        result.Items[0].ResourceName.Should().Be("Alice");
        result.Items[0].TotalHours.Should().Be(40);
    }

    [Fact]
    public async Task GetByResourceReportAsync_AppliesDateRangeFilter()
    {
        // Arrange
        var filter = CreateFilter(startDate: Monday, endDate: Monday.AddDays(7));
        _reportRepo.GetFilteredTimeEntryLinesAsync(filter, null)
            .Returns(new List<TimeEntryLine>());

        // Act
        var result = await _sut.GetByResourceReportAsync(filter, null);

        // Assert
        result.Items.Should().BeEmpty();
        result.TotalCount.Should().Be(0);
        await _reportRepo.Received(1).GetFilteredTimeEntryLinesAsync(filter, null);
    }

    [Fact]
    public async Task GetByResourceReportAsync_PaginatesCorrectly()
    {
        // Arrange — 3 lines, page size 2
        var user = CreateUser(1, "Alice");
        var entry = CreateEntry(10, 1, Monday, TimeEntryStatus.Submitted, 40, user);
        var lines = new List<TimeEntryLine>
        {
            CreateLine(entry, "Project A", "Task 1", TaskCategory.Project, 4, 4, 0, 0, 0),
            CreateLine(entry, "Project B", "Task 2", TaskCategory.PTO, 0, 0, 4, 4, 0),
            CreateLine(entry, "Project C", "Task 3", TaskCategory.SR, 0, 0, 0, 0, 4)
        };
        _reportRepo.GetFilteredTimeEntryLinesAsync(Arg.Any<ReportFilterDto>(), Arg.Any<List<int>?>())
            .Returns(lines);

        var filter = CreateFilter(page: 2, pageSize: 2);

        // Act
        var result = await _sut.GetByResourceReportAsync(filter, null);

        // Assert
        result.TotalCount.Should().Be(3);
        result.Page.Should().Be(2);
        result.PageSize.Should().Be(2);
        result.Items.Should().HaveCount(1); // page 2 of 3 items with pageSize 2
    }

    // ══════════════════════════════════════════════════
    //  GetByProjectReportAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task GetByProjectReportAsync_ReturnsProjectGroupedData()
    {
        // Arrange
        var user = CreateUser(1, "Alice");
        var entry = CreateEntry(10, 1, Monday, TimeEntryStatus.Submitted, 40, user);
        var lines = new List<TimeEntryLine>
        {
            CreateLine(entry, "Project X", "Backend Dev", TaskCategory.Project, 8, 8, 8, 0, 0),
            CreateLine(entry, "Project Y", "Frontend Dev", TaskCategory.Project, 0, 0, 0, 8, 8)
        };
        _reportRepo.GetFilteredTimeEntryLinesAsync(Arg.Any<ReportFilterDto>(), Arg.Any<List<int>?>())
            .Returns(lines);

        var filter = CreateFilter();

        // Act
        var result = await _sut.GetByProjectReportAsync(filter, null);

        // Assert
        result.Items.Should().HaveCount(2);
        result.Items.Should().Contain(r => r.ProjectName == "Project X" && r.TotalHours == 24);
        result.Items.Should().Contain(r => r.ProjectName == "Project Y" && r.TotalHours == 16);
    }

    // ══════════════════════════════════════════════════
    //  GetUtilizationReportAsync
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task GetUtilizationReportAsync_CalculatesUtilizationPercentage()
    {
        // Arrange — 1 user with 80h over a 2-week period (standard = 80h) → 100%
        var user = CreateUser(1, "Alice");
        var entries = new List<TimeEntry>
        {
            CreateEntry(10, 1, Monday, TimeEntryStatus.Approved, 40, user),
            CreateEntry(11, 1, Monday.AddDays(-7), TimeEntryStatus.Approved, 40, user)
        };
        _reportRepo.GetUtilizationDataAsync(Arg.Any<ReportFilterDto>(), Arg.Any<List<int>?>())
            .Returns(entries);

        var filter = CreateFilter(startDate: Monday.AddDays(-7), endDate: Monday.AddDays(7));

        // Act
        var result = await _sut.GetUtilizationReportAsync(filter, null);

        // Assert
        result.Items.Should().HaveCount(1);
        result.Items[0].ResourceName.Should().Be("Alice");
        result.Items[0].TotalHoursLogged.Should().Be(80);
        result.Items[0].UtilizationPercent.Should().Be(100.0m);
    }

    [Fact]
    public async Task GetUtilizationReportAsync_HandlesEmptyPeriod()
    {
        // Arrange — no entries
        _reportRepo.GetUtilizationDataAsync(Arg.Any<ReportFilterDto>(), Arg.Any<List<int>?>())
            .Returns(new List<TimeEntry>());

        var filter = CreateFilter(startDate: Monday, endDate: Monday.AddDays(7));

        // Act
        var result = await _sut.GetUtilizationReportAsync(filter, null);

        // Assert
        result.Items.Should().BeEmpty();
        result.TotalCount.Should().Be(0);
    }
}
