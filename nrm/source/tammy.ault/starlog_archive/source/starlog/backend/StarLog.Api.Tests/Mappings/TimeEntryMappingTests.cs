using FluentAssertions;
using StarLog.Api.Mappings;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using Xunit;

namespace StarLog.Api.Tests.Mappings;

public class TimeEntryMappingTests
{
    // ── TimeEntry.ToDto ──

    [Fact]
    public void TimeEntryToDto_MapsAllFieldsIncludingLines()
    {
        var entry = new TimeEntry
        {
            Id = 10,
            UserId = 1,
            WeekStartDate = new DateOnly(2026, 3, 23),
            Status = TimeEntryStatus.Submitted,
            TotalHours = 44,
            CreatedAt = new DateTime(2026, 3, 23, 8, 0, 0, DateTimeKind.Utc),
            UpdatedAt = new DateTime(2026, 3, 24, 10, 0, 0, DateTimeKind.Utc),
            User = new User { Id = 1, DisplayName = "Jane Doe" },
            Lines = new List<TimeEntryLine>
            {
                new()
                {
                    Id = 1,
                    TaskId = 5,
                    Monday = 8, Tuesday = 8, Wednesday = 8, Thursday = 8, Friday = 8,
                    Notes = "Project work",
                    TaskItem = new TaskItem
                    {
                        Id = 5, Name = "Development", Category = TaskCategory.Project,
                        Project = new Project { Id = 1, Name = "StarLog" }
                    }
                },
                new()
                {
                    Id = 2,
                    TaskId = 6,
                    Monday = 0, Tuesday = 0, Wednesday = 4, Thursday = 0, Friday = 0,
                    Notes = null,
                    TaskItem = new TaskItem
                    {
                        Id = 6, Name = "PTO Day", Category = TaskCategory.PTO,
                        Project = null
                    }
                }
            }
        };

        var dto = entry.ToDto();

        dto.Id.Should().Be(10);
        dto.UserId.Should().Be(1);
        dto.UserDisplayName.Should().Be("Jane Doe");
        dto.WeekStartDate.Should().Be(new DateOnly(2026, 3, 23));
        dto.Status.Should().Be("Submitted");
        dto.TotalHours.Should().Be(44);
        dto.CreatedAt.Should().Be(new DateTime(2026, 3, 23, 8, 0, 0, DateTimeKind.Utc));
        dto.UpdatedAt.Should().Be(new DateTime(2026, 3, 24, 10, 0, 0, DateTimeKind.Utc));
        dto.Lines.Should().HaveCount(2);
    }

    [Fact]
    public void TimeEntryToDto_UserDisplayNameEmpty_WhenUserNavigationNull()
    {
        var entry = new TimeEntry
        {
            Id = 1,
            UserId = 1,
            WeekStartDate = new DateOnly(2026, 3, 23),
            Status = TimeEntryStatus.Draft,
            User = null!,
            Lines = new List<TimeEntryLine>()
        };

        var dto = entry.ToDto();

        dto.UserDisplayName.Should().BeEmpty();
    }

    // ── TimeEntryLine.ToDto ──

    [Fact]
    public void TimeEntryLineToDto_CalculatesLineTotalCorrectly()
    {
        var line = new TimeEntryLine
        {
            Id = 1,
            TaskId = 5,
            Monday = 2.5m,
            Tuesday = 3.0m,
            Wednesday = 4.0m,
            Thursday = 1.5m,
            Friday = 6.0m,
            Notes = "Mixed hours",
            TaskItem = new TaskItem
            {
                Id = 5, Name = "Dev Task", Category = TaskCategory.Project,
                Project = new Project { Id = 1, Name = "MyProject" }
            }
        };

        var dto = line.ToDto();

        dto.LineTotal.Should().Be(17.0m); // 2.5 + 3.0 + 4.0 + 1.5 + 6.0
        dto.Id.Should().Be(1);
        dto.TaskItemId.Should().Be(5);
        dto.TaskItemName.Should().Be("Dev Task");
        dto.ProjectName.Should().Be("MyProject");
        dto.Category.Should().Be("Project");
        dto.Monday.Should().Be(2.5m);
        dto.Tuesday.Should().Be(3.0m);
        dto.Wednesday.Should().Be(4.0m);
        dto.Thursday.Should().Be(1.5m);
        dto.Friday.Should().Be(6.0m);
        dto.Notes.Should().Be("Mixed hours");
    }

    [Fact]
    public void TimeEntryLineToDto_LineTotalIsZero_WhenAllDaysAreZero()
    {
        var line = new TimeEntryLine
        {
            Id = 2,
            TaskId = 3,
            Monday = 0, Tuesday = 0, Wednesday = 0, Thursday = 0, Friday = 0,
            TaskItem = new TaskItem
            {
                Id = 3, Name = "Empty Task", Category = TaskCategory.Other
            }
        };

        var dto = line.ToDto();

        dto.LineTotal.Should().Be(0);
    }

    [Fact]
    public void TimeEntryLineToDto_ProjectNameNull_WhenNoProject()
    {
        var line = new TimeEntryLine
        {
            Id = 3,
            TaskId = 6,
            Monday = 8, Tuesday = 0, Wednesday = 0, Thursday = 0, Friday = 0,
            TaskItem = new TaskItem
            {
                Id = 6, Name = "PTO", Category = TaskCategory.PTO,
                Project = null
            }
        };

        var dto = line.ToDto();

        dto.ProjectName.Should().BeNull();
        dto.Category.Should().Be("PTO");
    }
}
