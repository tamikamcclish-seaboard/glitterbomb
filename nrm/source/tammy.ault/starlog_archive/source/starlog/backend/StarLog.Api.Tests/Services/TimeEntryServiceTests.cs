using FluentAssertions;
using Microsoft.Extensions.Logging;
using NSubstitute;
using NSubstitute.ReturnsExtensions;
using StarLog.Api.DTOs.TimeEntries;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using StarLog.Api.Repositories;
using StarLog.Api.Services;
using Xunit;

namespace StarLog.Api.Tests.Services;

public class TimeEntryServiceTests
{
    private readonly ITimeEntryRepository _timeEntryRepo;
    private readonly IUserRepository _userRepo;
    private readonly IUserTaskPreferenceRepository _preferenceRepo;
    private readonly ILogger<TimeEntryService> _logger;
    private readonly TimeEntryService _sut;

    private static readonly DateOnly Monday = new(2026, 3, 23);

    public TimeEntryServiceTests()
    {
        _timeEntryRepo = Substitute.For<ITimeEntryRepository>();
        _userRepo = Substitute.For<IUserRepository>();
        _preferenceRepo = Substitute.For<IUserTaskPreferenceRepository>();
        _logger = Substitute.For<ILogger<TimeEntryService>>();
        _sut = new TimeEntryService(_timeEntryRepo, _userRepo, _preferenceRepo, _logger);
    }

    // ── Helpers ──

    private static TimeEntry CreateDraftEntry(int id, int userId, DateOnly weekStart, List<TimeEntryLine>? lines = null)
    {
        var entry = new TimeEntry
        {
            Id = id,
            UserId = userId,
            WeekStartDate = weekStart,
            Status = TimeEntryStatus.Draft,
            User = new User { Id = userId, DisplayName = "Test User", Role = UserRole.Resource },
            Lines = lines ?? new List<TimeEntryLine>()
        };
        return entry;
    }

    private static TimeEntryLine CreateLine(int id, int taskId, decimal mon = 0, decimal tue = 0,
        decimal wed = 0, decimal thu = 0, decimal fri = 0)
    {
        return new TimeEntryLine
        {
            Id = id,
            TaskId = taskId,
            Monday = mon,
            Tuesday = tue,
            Wednesday = wed,
            Thursday = thu,
            Friday = fri,
            TaskItem = new TaskItem
            {
                Id = taskId,
                Name = $"Task {taskId}",
                Category = TaskCategory.Project,
                Project = new Project { Id = 1, Name = "Test Project" }
            }
        };
    }

    private static UpsertTimeEntryDto CreateUpsertDto(DateOnly weekStart, List<UpsertTimeEntryLineDto>? lines = null)
    {
        return new UpsertTimeEntryDto
        {
            WeekStartDate = weekStart,
            Lines = lines ?? new List<UpsertTimeEntryLineDto>
            {
                new() { TaskItemId = 1, Monday = 8, Tuesday = 8, Wednesday = 8, Thursday = 8, Friday = 8 }
            }
        };
    }

    private void SetupReloadAfterSave(TimeEntry entry)
    {
        _timeEntryRepo.GetByIdWithLinesAsync(entry.Id).Returns(entry);
    }

    // ══════════════════════════════════════════════════
    //  Upsert
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task UpsertTimeEntryAsync_CreatesNewEntry_WhenNoneExistsForUserAndWeek()
    {
        _timeEntryRepo.GetByUserAndWeekAsync(1, Monday).ReturnsNull();
        _timeEntryRepo.When(r => r.AddAsync(Arg.Any<TimeEntry>()))
            .Do(ci => ci.Arg<TimeEntry>().Id = 100);

        var saved = CreateDraftEntry(100, 1, Monday, new List<TimeEntryLine>
        {
            CreateLine(1, 1, 8, 8, 8, 8, 8)
        });
        saved.TotalHours = 40;
        _timeEntryRepo.GetByIdWithLinesAsync(100).Returns(saved);

        var dto = CreateUpsertDto(Monday);

        var (result, isNew) = await _sut.UpsertTimeEntryAsync(1, dto);

        isNew.Should().BeTrue();
        result.Should().NotBeNull();
        result.TotalHours.Should().Be(40);
        await _timeEntryRepo.Received(1).AddAsync(Arg.Any<TimeEntry>());
    }

    [Fact]
    public async Task UpsertTimeEntryAsync_UpdatesExistingDraftEntry()
    {
        var existing = CreateDraftEntry(10, 1, Monday, new List<TimeEntryLine>
        {
            CreateLine(1, 1, 4, 4, 4, 4, 4)
        });
        _timeEntryRepo.GetByUserAndWeekAsync(1, Monday).Returns(existing);

        var updated = CreateDraftEntry(10, 1, Monday, new List<TimeEntryLine>
        {
            CreateLine(1, 1, 8, 8, 8, 8, 8)
        });
        updated.TotalHours = 40;
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(updated);

        var dto = CreateUpsertDto(Monday, new List<UpsertTimeEntryLineDto>
        {
            new() { Id = 1, TaskItemId = 1, Monday = 8, Tuesday = 8, Wednesday = 8, Thursday = 8, Friday = 8 }
        });

        var (result, isNew) = await _sut.UpsertTimeEntryAsync(1, dto);

        isNew.Should().BeFalse();
        result.TotalHours.Should().Be(40);
        await _timeEntryRepo.Received(1).UpdateAsync(Arg.Any<TimeEntry>());
    }

    [Fact]
    public async Task UpsertTimeEntryAsync_RejectsUpdateOfSubmittedEntry()
    {
        var existing = CreateDraftEntry(10, 1, Monday);
        existing.Status = TimeEntryStatus.Submitted;
        _timeEntryRepo.GetByUserAndWeekAsync(1, Monday).Returns(existing);

        var dto = CreateUpsertDto(Monday);

        var act = () => _sut.UpsertTimeEntryAsync(1, dto);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Draft*");
    }

    [Fact]
    public async Task UpsertTimeEntryAsync_RejectsUpdateOfApprovedEntry()
    {
        var existing = CreateDraftEntry(10, 1, Monday);
        existing.Status = TimeEntryStatus.Approved;
        _timeEntryRepo.GetByUserAndWeekAsync(1, Monday).Returns(existing);

        var dto = CreateUpsertDto(Monday);

        var act = () => _sut.UpsertTimeEntryAsync(1, dto);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Draft*");
    }

    [Fact]
    public async Task UpsertTimeEntryAsync_CalculatesTotalHoursCorrectly()
    {
        _timeEntryRepo.GetByUserAndWeekAsync(1, Monday).ReturnsNull();
        _timeEntryRepo.When(r => r.AddAsync(Arg.Any<TimeEntry>()))
            .Do(ci =>
            {
                var entry = ci.Arg<TimeEntry>();
                entry.Id = 100;
                // Verify TotalHours is set before save
                entry.TotalHours.Should().Be(15); // 1+2+3+4+5
            });

        var saved = CreateDraftEntry(100, 1, Monday, new List<TimeEntryLine>
        {
            CreateLine(1, 1, 1, 2, 3, 4, 5)
        });
        saved.TotalHours = 15;
        _timeEntryRepo.GetByIdWithLinesAsync(100).Returns(saved);

        var dto = CreateUpsertDto(Monday, new List<UpsertTimeEntryLineDto>
        {
            new() { TaskItemId = 1, Monday = 1, Tuesday = 2, Wednesday = 3, Thursday = 4, Friday = 5 }
        });

        var (result, _) = await _sut.UpsertTimeEntryAsync(1, dto);

        result.TotalHours.Should().Be(15);
    }

    [Fact]
    public async Task UpsertTimeEntryAsync_RemovesLinesNotInRequest()
    {
        var existing = CreateDraftEntry(10, 1, Monday, new List<TimeEntryLine>
        {
            CreateLine(1, 1, 8, 8, 8, 8, 8),
            CreateLine(2, 2, 4, 4, 4, 4, 4)
        });
        _timeEntryRepo.GetByUserAndWeekAsync(1, Monday).Returns(existing);

        var updated = CreateDraftEntry(10, 1, Monday, new List<TimeEntryLine>
        {
            CreateLine(1, 1, 8, 8, 8, 8, 8)
        });
        updated.TotalHours = 40;
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(updated);

        // Only keep line 1, remove line 2
        var dto = CreateUpsertDto(Monday, new List<UpsertTimeEntryLineDto>
        {
            new() { Id = 1, TaskItemId = 1, Monday = 8, Tuesday = 8, Wednesday = 8, Thursday = 8, Friday = 8 }
        });

        await _sut.UpsertTimeEntryAsync(1, dto);

        await _timeEntryRepo.Received(1).RemoveLinesAsync(
            Arg.Is<IEnumerable<TimeEntryLine>>(lines => lines.Any(l => l.Id == 2)));
    }

    [Fact]
    public async Task UpsertTimeEntryAsync_AddsNewLinesOnUpdate()
    {
        var existing = CreateDraftEntry(10, 1, Monday, new List<TimeEntryLine>
        {
            CreateLine(1, 1, 8, 8, 8, 8, 8)
        });
        _timeEntryRepo.GetByUserAndWeekAsync(1, Monday).Returns(existing);

        var updated = CreateDraftEntry(10, 1, Monday, new List<TimeEntryLine>
        {
            CreateLine(1, 1, 8, 8, 8, 8, 8),
            CreateLine(3, 2, 4, 4, 4, 4, 4)
        });
        updated.TotalHours = 60;
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(updated);

        // Keep line 1, add new line (no Id)
        var dto = CreateUpsertDto(Monday, new List<UpsertTimeEntryLineDto>
        {
            new() { Id = 1, TaskItemId = 1, Monday = 8, Tuesday = 8, Wednesday = 8, Thursday = 8, Friday = 8 },
            new() { TaskItemId = 2, Monday = 4, Tuesday = 4, Wednesday = 4, Thursday = 4, Friday = 4 }
        });

        var (result, _) = await _sut.UpsertTimeEntryAsync(1, dto);

        // The new line was added to the existing entry's Lines collection
        existing.Lines.Should().HaveCount(2);
        await _timeEntryRepo.Received(1).UpdateAsync(existing);
    }

    // ══════════════════════════════════════════════════
    //  Submit
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task SubmitTimeEntryAsync_DraftToSubmitted_Success()
    {
        var entry = CreateDraftEntry(10, 1, Monday, new List<TimeEntryLine>
        {
            CreateLine(1, 1, 8, 8, 8, 8, 8)
        });
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(entry);

        var result = await _sut.SubmitTimeEntryAsync(1, 10);

        entry.Status.Should().Be(TimeEntryStatus.Submitted);
        entry.SubmittedAt.Should().NotBeNull();
        await _timeEntryRepo.Received(1).UpdateAsync(entry);
    }

    [Fact]
    public async Task SubmitTimeEntryAsync_NonDraft_ThrowsError()
    {
        var entry = CreateDraftEntry(10, 1, Monday);
        entry.Status = TimeEntryStatus.Submitted;
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(entry);

        var act = () => _sut.SubmitTimeEntryAsync(1, 10);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Draft*");
    }

    [Fact]
    public async Task SubmitTimeEntryAsync_WrongUser_ThrowsError()
    {
        var entry = CreateDraftEntry(10, 2, Monday); // belongs to user 2
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(entry);

        var act = () => _sut.SubmitTimeEntryAsync(1, 10); // user 1 tries to submit

        await act.Should().ThrowAsync<UnauthorizedAccessException>()
            .WithMessage("*your own*");
    }

    [Fact]
    public async Task SubmitTimeEntryAsync_EntryNotFound_ThrowsError()
    {
        _timeEntryRepo.GetByIdWithLinesAsync(99).ReturnsNull();

        var act = () => _sut.SubmitTimeEntryAsync(1, 99);

        await act.Should().ThrowAsync<KeyNotFoundException>()
            .WithMessage("*99*not found*");
    }

    [Fact]
    public async Task SubmitTimeEntryAsync_UpdatesUserTaskPreferences()
    {
        var entry = CreateDraftEntry(10, 1, Monday, new List<TimeEntryLine>
        {
            CreateLine(1, 5, 8, 8, 8, 8, 8),
            CreateLine(2, 7, 4, 4, 4, 4, 4)
        });
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(entry);

        await _sut.SubmitTimeEntryAsync(1, 10);

        await _preferenceRepo.Received(1).UpsertAsync(1, 5, 1);
        await _preferenceRepo.Received(1).UpsertAsync(1, 7, 1);
    }

    // ══════════════════════════════════════════════════
    //  Approve
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task ApproveTimeEntryAsync_ManagerApprovesDirectReport_Success()
    {
        var entry = CreateDraftEntry(10, 1, Monday);
        entry.Status = TimeEntryStatus.Submitted;
        entry.User = new User { Id = 1, DisplayName = "Report", ManagerId = 50, Role = UserRole.Resource };
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(entry);

        var manager = new User { Id = 50, DisplayName = "Manager", Role = UserRole.Manager };
        _userRepo.GetByIdAsync(50).Returns(manager);

        var result = await _sut.ApproveTimeEntryAsync(50, 10);

        entry.Status.Should().Be(TimeEntryStatus.Approved);
        entry.ApprovedById.Should().Be(50);
        entry.ApprovedAt.Should().NotBeNull();
        await _timeEntryRepo.Received(1).UpdateAsync(entry);
    }

    [Fact]
    public async Task ApproveTimeEntryAsync_NonManagerOfUser_Throws403()
    {
        var entry = CreateDraftEntry(10, 1, Monday);
        entry.Status = TimeEntryStatus.Submitted;
        entry.User = new User { Id = 1, DisplayName = "Report", ManagerId = 50, Role = UserRole.Resource };
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(entry);

        // User 99 is a Manager but NOT the manager of this user
        var otherManager = new User { Id = 99, DisplayName = "Other Manager", Role = UserRole.Manager };
        _userRepo.GetByIdAsync(99).Returns(otherManager);

        var act = () => _sut.ApproveTimeEntryAsync(99, 10);

        await act.Should().ThrowAsync<UnauthorizedAccessException>()
            .WithMessage("*direct reports*");
    }

    [Fact]
    public async Task ApproveTimeEntryAsync_AdminCanApproveAnyone()
    {
        var entry = CreateDraftEntry(10, 1, Monday);
        entry.Status = TimeEntryStatus.Submitted;
        entry.User = new User { Id = 1, DisplayName = "Report", ManagerId = 50, Role = UserRole.Resource };
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(entry);

        var admin = new User { Id = 99, DisplayName = "Admin", Role = UserRole.Admin };
        _userRepo.GetByIdAsync(99).Returns(admin);

        var result = await _sut.ApproveTimeEntryAsync(99, 10);

        entry.Status.Should().Be(TimeEntryStatus.Approved);
        entry.ApprovedById.Should().Be(99);
    }

    [Fact]
    public async Task ApproveTimeEntryAsync_NonSubmitted_ThrowsError()
    {
        var entry = CreateDraftEntry(10, 1, Monday); // Draft status
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(entry);

        var act = () => _sut.ApproveTimeEntryAsync(50, 10);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Submitted*");
    }

    // ══════════════════════════════════════════════════
    //  Reject
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task RejectTimeEntryAsync_SubmittedToDraft_Success()
    {
        var entry = CreateDraftEntry(10, 1, Monday);
        entry.Status = TimeEntryStatus.Submitted;
        entry.SubmittedAt = DateTime.UtcNow;
        entry.User = new User { Id = 1, DisplayName = "Report", ManagerId = 50, Role = UserRole.Resource };
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(entry);

        var manager = new User { Id = 50, DisplayName = "Manager", Role = UserRole.Manager };
        _userRepo.GetByIdAsync(50).Returns(manager);

        var result = await _sut.RejectTimeEntryAsync(50, 10);

        entry.Status.Should().Be(TimeEntryStatus.Draft);
        entry.SubmittedAt.Should().BeNull();
        await _timeEntryRepo.Received(1).UpdateAsync(entry);
    }

    [Fact]
    public async Task RejectTimeEntryAsync_NonSubmitted_ThrowsError()
    {
        var entry = CreateDraftEntry(10, 1, Monday); // Draft status
        _timeEntryRepo.GetByIdWithLinesAsync(10).Returns(entry);

        var act = () => _sut.RejectTimeEntryAsync(50, 10);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*Submitted*");
    }

    // ══════════════════════════════════════════════════
    //  Prepopulate
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task GetPrepopulateAsync_ReturnsPriorWeekLinesWithZeroHours()
    {
        var priorWeek = Monday.AddDays(-7);
        var priorEntry = CreateDraftEntry(5, 1, priorWeek, new List<TimeEntryLine>
        {
            CreateLine(1, 10, 8, 8, 8, 8, 8),
            CreateLine(2, 20, 4, 4, 4, 4, 4)
        });
        _timeEntryRepo.GetByUserAndWeekWithLinesAsync(1, priorWeek).Returns(priorEntry);

        var result = await _sut.GetPrepopulateAsync(1, Monday);

        result.WeekStartDate.Should().Be(Monday);
        result.Lines.Should().HaveCount(2);
        result.Lines[0].TaskItemId.Should().Be(10);
        result.Lines[1].TaskItemId.Should().Be(20);
    }

    [Fact]
    public async Task GetPrepopulateAsync_FallsBackToPreferences_WhenNoPriorWeek()
    {
        var priorWeek = Monday.AddDays(-7);
        _timeEntryRepo.GetByUserAndWeekWithLinesAsync(1, priorWeek).ReturnsNull();

        var preferences = new List<UserTaskPreference>
        {
            new()
            {
                Id = 1, UserId = 1, TaskId = 30, UsageCount = 5,
                TaskItem = new TaskItem
                {
                    Id = 30, Name = "Preferred Task", Category = TaskCategory.Project,
                    Project = new Project { Id = 1, Name = "Pref Project" }
                }
            }
        };
        _preferenceRepo.GetByUserIdAsync(1, 5).Returns(preferences);

        var result = await _sut.GetPrepopulateAsync(1, Monday);

        result.Lines.Should().HaveCount(1);
        result.Lines[0].TaskItemId.Should().Be(30);
        result.Lines[0].TaskItemName.Should().Be("Preferred Task");
    }

    [Fact]
    public async Task GetPrepopulateAsync_ReturnsEmpty_WhenNoPriorWeekAndNoPreferences()
    {
        var priorWeek = Monday.AddDays(-7);
        _timeEntryRepo.GetByUserAndWeekWithLinesAsync(1, priorWeek).ReturnsNull();
        _preferenceRepo.GetByUserIdAsync(1, 5).Returns(new List<UserTaskPreference>());

        var result = await _sut.GetPrepopulateAsync(1, Monday);

        result.Lines.Should().BeEmpty();
        result.WeekStartDate.Should().Be(Monday);
    }

    // ══════════════════════════════════════════════════
    //  Team
    // ══════════════════════════════════════════════════

    [Fact]
    public async Task GetTeamTimeEntriesAsync_ManagerSeesOnlyDirectReports()
    {
        var report1 = new User
        {
            Id = 2, DisplayName = "Report 1", ManagerId = 1, Role = UserRole.Resource,
            ResourceType = ResourceType.FTE, Manager = new User { Id = 1, DisplayName = "Manager" }
        };
        var report2 = new User
        {
            Id = 3, DisplayName = "Report 2", ManagerId = 1, Role = UserRole.Resource,
            ResourceType = ResourceType.CNTR, Manager = new User { Id = 1, DisplayName = "Manager" }
        };
        _userRepo.GetByManagerIdAsync(1).Returns(new List<User> { report1, report2 });

        var entries = new List<TimeEntry>
        {
            new()
            {
                Id = 10, UserId = 2, WeekStartDate = Monday,
                Status = TimeEntryStatus.Submitted, TotalHours = 40
            }
        };
        _timeEntryRepo.GetTeamEntriesAsync(Arg.Is<List<int>>(ids => ids.Contains(2) && ids.Contains(3)), Monday)
            .Returns(entries);

        var result = await _sut.GetTeamTimeEntriesAsync(1, "Manager", Monday);

        result.Should().HaveCount(2);
        result.Should().Contain(r => r.UserId == 2);
        result.Should().Contain(r => r.UserId == 3);
        await _userRepo.Received(1).GetByManagerIdAsync(1);
        await _userRepo.DidNotReceive().GetAllAsync();
    }

    [Fact]
    public async Task GetTeamTimeEntriesAsync_AdminSeesAllUsers()
    {
        var users = new List<User>
        {
            new()
            {
                Id = 1, DisplayName = "User A", Role = UserRole.Resource,
                ResourceType = ResourceType.FTE
            },
            new()
            {
                Id = 2, DisplayName = "User B", Role = UserRole.Manager,
                ResourceType = ResourceType.FTE
            }
        };
        _userRepo.GetAllAsync().Returns(users);
        _timeEntryRepo.GetTeamEntriesAsync(Arg.Any<List<int>>(), Monday).Returns(new List<TimeEntry>());

        var result = await _sut.GetTeamTimeEntriesAsync(99, "Admin", Monday);

        result.Should().HaveCount(2);
        await _userRepo.Received(1).GetAllAsync();
        await _userRepo.DidNotReceive().GetByManagerIdAsync(Arg.Any<int>());
    }

    [Fact]
    public async Task GetTeamTimeEntriesAsync_IncludesNonSubmittersWithHasSubmittedFalse()
    {
        var report = new User
        {
            Id = 2, DisplayName = "Non-Submitter", ManagerId = 1, Role = UserRole.Resource,
            ResourceType = ResourceType.FTE, Manager = new User { Id = 1, DisplayName = "Manager" }
        };
        _userRepo.GetByManagerIdAsync(1).Returns(new List<User> { report });
        _timeEntryRepo.GetTeamEntriesAsync(Arg.Any<List<int>>(), Monday).Returns(new List<TimeEntry>());

        var result = await _sut.GetTeamTimeEntriesAsync(1, "Manager", Monday);

        result.Should().HaveCount(1);
        result[0].HasSubmitted.Should().BeFalse();
        result[0].Status.Should().Be("None");
        result[0].TotalHours.Should().Be(0);
    }

    [Fact]
    public async Task GetTeamTimeEntriesAsync_IsOverThreshold_WhenHoursGteFortyFive()
    {
        var report = new User
        {
            Id = 2, DisplayName = "Hard Worker", ManagerId = 1, Role = UserRole.Resource,
            ResourceType = ResourceType.FTE, Manager = new User { Id = 1, DisplayName = "Manager" }
        };
        _userRepo.GetByManagerIdAsync(1).Returns(new List<User> { report });

        var entries = new List<TimeEntry>
        {
            new()
            {
                Id = 10, UserId = 2, WeekStartDate = Monday,
                Status = TimeEntryStatus.Submitted, TotalHours = 45
            }
        };
        _timeEntryRepo.GetTeamEntriesAsync(Arg.Any<List<int>>(), Monday).Returns(entries);

        var result = await _sut.GetTeamTimeEntriesAsync(1, "Manager", Monday);

        result[0].IsOverThreshold.Should().BeTrue();
        result[0].TotalHours.Should().Be(45);
    }

    [Fact]
    public async Task GetTeamTimeEntriesAsync_IsOverThreshold_FalseWhenUnderFortyFive()
    {
        var report = new User
        {
            Id = 2, DisplayName = "Normal Worker", ManagerId = 1, Role = UserRole.Resource,
            ResourceType = ResourceType.FTE, Manager = new User { Id = 1, DisplayName = "Manager" }
        };
        _userRepo.GetByManagerIdAsync(1).Returns(new List<User> { report });

        var entries = new List<TimeEntry>
        {
            new()
            {
                Id = 10, UserId = 2, WeekStartDate = Monday,
                Status = TimeEntryStatus.Submitted, TotalHours = 40
            }
        };
        _timeEntryRepo.GetTeamEntriesAsync(Arg.Any<List<int>>(), Monday).Returns(entries);

        var result = await _sut.GetTeamTimeEntriesAsync(1, "Manager", Monday);

        result[0].IsOverThreshold.Should().BeFalse();
    }
}
