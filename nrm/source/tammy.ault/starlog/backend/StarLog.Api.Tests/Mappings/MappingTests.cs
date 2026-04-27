using FluentAssertions;
using StarLog.Api.Mappings;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using Xunit;

namespace StarLog.Api.Tests.Mappings;

public class MappingTests
{
    // ── User.ToDto ──

    [Fact]
    public void UserToDto_MapsAllFieldsCorrectly()
    {
        var manager = new User { Id = 10, DisplayName = "Manager Person" };
        var user = new User
        {
            Id = 1,
            EntraObjectId = "entra-123",
            Email = "test@example.com",
            DisplayName = "Test User",
            Role = UserRole.Manager,
            ResourceType = ResourceType.CNTR,
            ManagerId = 10,
            Manager = manager,
            IsActive = true,
            CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc),
            UpdatedAt = new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc)
        };

        var dto = user.ToDto();

        dto.Id.Should().Be(1);
        dto.EntraObjectId.Should().Be("entra-123");
        dto.Email.Should().Be("test@example.com");
        dto.DisplayName.Should().Be("Test User");
        dto.Role.Should().Be("Manager");
        dto.ResourceType.Should().Be("CNTR");
        dto.ManagerId.Should().Be(10);
        dto.ManagerName.Should().Be("Manager Person");
        dto.IsActive.Should().BeTrue();
        dto.CreatedAt.Should().Be(new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc));
        dto.UpdatedAt.Should().Be(new DateTime(2026, 3, 1, 0, 0, 0, DateTimeKind.Utc));
    }

    [Fact]
    public void UserToDto_ManagerNameIsNull_WhenNoManagerNavigation()
    {
        var user = new User
        {
            Id = 2,
            EntraObjectId = "entra-456",
            Email = "solo@example.com",
            DisplayName = "Solo User",
            Role = UserRole.Resource,
            ResourceType = ResourceType.FTE,
            ManagerId = null,
            Manager = null,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        var dto = user.ToDto();

        dto.ManagerId.Should().BeNull();
        dto.ManagerName.Should().BeNull();
    }

    // ── User.ToCurrentUserDto ──

    [Fact]
    public void UserToCurrentUserDto_MapsFieldsCorrectly()
    {
        var manager = new User { Id = 10, DisplayName = "Boss Name" };
        var user = new User
        {
            Id = 5,
            Email = "current@example.com",
            DisplayName = "Current User",
            Role = UserRole.Manager,
            ResourceType = ResourceType.FTE,
            Manager = manager
        };

        var dto = user.ToCurrentUserDto();

        dto.Id.Should().Be(5);
        dto.Email.Should().Be("current@example.com");
        dto.DisplayName.Should().Be("Current User");
        dto.Role.Should().Be("Manager");
        dto.ResourceType.Should().Be("FTE");
        dto.ManagerName.Should().Be("Boss Name");
    }

    [Fact]
    public void UserToCurrentUserDto_ResourcePermissions()
    {
        var user = new User { Id = 1, Role = UserRole.Resource };

        var dto = user.ToCurrentUserDto();

        dto.Permissions.Should().Contain("time-entry:own");
        dto.Permissions.Should().Contain("reports:own");
        dto.Permissions.Should().HaveCount(2);
    }

    [Fact]
    public void UserToCurrentUserDto_ManagerPermissions()
    {
        var user = new User { Id = 2, Role = UserRole.Manager };

        var dto = user.ToCurrentUserDto();

        dto.Permissions.Should().Contain("time-entry:own");
        dto.Permissions.Should().Contain("reports:own");
        dto.Permissions.Should().Contain("time-entry:team:view");
        dto.Permissions.Should().Contain("time-entry:team:approve");
        dto.Permissions.Should().Contain("reports:team");
        dto.Permissions.Should().HaveCount(5);
    }

    [Fact]
    public void UserToCurrentUserDto_AdminPermissions()
    {
        var user = new User { Id = 3, Role = UserRole.Admin };

        var dto = user.ToCurrentUserDto();

        dto.Permissions.Should().Contain("time-entry:own");
        dto.Permissions.Should().Contain("reports:own");
        dto.Permissions.Should().Contain("time-entry:team:view");
        dto.Permissions.Should().Contain("time-entry:team:approve");
        dto.Permissions.Should().Contain("reports:team");
        dto.Permissions.Should().Contain("admin:users");
        dto.Permissions.Should().Contain("admin:projects");
        dto.Permissions.Should().Contain("admin:tasks");
        dto.Permissions.Should().Contain("admin:settings");
        dto.Permissions.Should().HaveCount(9);
    }

    [Fact]
    public void UserToCurrentUserDto_ManagerNameIsNull_WhenNoManager()
    {
        var user = new User { Id = 1, Role = UserRole.Resource, Manager = null };

        var dto = user.ToCurrentUserDto();

        dto.ManagerName.Should().BeNull();
    }

    // ── Project.ToDto ──

    [Fact]
    public void ProjectToDto_MapsAllFieldsCorrectly()
    {
        var project = new Project
        {
            Id = 42,
            Name = "StarLog",
            IsActive = true,
            CreatedAt = new DateTime(2026, 2, 1, 0, 0, 0, DateTimeKind.Utc),
            UpdatedAt = new DateTime(2026, 3, 15, 0, 0, 0, DateTimeKind.Utc)
        };

        var dto = project.ToDto();

        dto.Id.Should().Be(42);
        dto.Name.Should().Be("StarLog");
        dto.IsActive.Should().BeTrue();
        dto.CreatedAt.Should().Be(new DateTime(2026, 2, 1, 0, 0, 0, DateTimeKind.Utc));
        dto.UpdatedAt.Should().Be(new DateTime(2026, 3, 15, 0, 0, 0, DateTimeKind.Utc));
    }

    [Fact]
    public void ProjectToDto_InactiveProject()
    {
        var project = new Project
        {
            Id = 7,
            Name = "Archived Project",
            IsActive = false,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        var dto = project.ToDto();

        dto.IsActive.Should().BeFalse();
        dto.Name.Should().Be("Archived Project");
    }

    // ── TaskItem.ToDto ──

    [Fact]
    public void TaskItemToDto_MapsAllFieldsCorrectly_WithProject()
    {
        var project = new Project { Id = 10, Name = "Main Project" };
        var taskItem = new TaskItem
        {
            Id = 99,
            Name = "Development",
            Category = TaskCategory.Project,
            ProjectId = 10,
            Project = project,
            IsActive = true,
            CreatedAt = new DateTime(2026, 1, 15, 0, 0, 0, DateTimeKind.Utc),
            UpdatedAt = new DateTime(2026, 2, 20, 0, 0, 0, DateTimeKind.Utc)
        };

        var dto = taskItem.ToDto();

        dto.Id.Should().Be(99);
        dto.Name.Should().Be("Development");
        dto.Category.Should().Be("Project");
        dto.ProjectId.Should().Be(10);
        dto.ProjectName.Should().Be("Main Project");
        dto.IsActive.Should().BeTrue();
        dto.CreatedAt.Should().Be(new DateTime(2026, 1, 15, 0, 0, 0, DateTimeKind.Utc));
        dto.UpdatedAt.Should().Be(new DateTime(2026, 2, 20, 0, 0, 0, DateTimeKind.Utc));
    }

    [Fact]
    public void TaskItemToDto_ProjectNameIsNull_WhenNoProjectNavigation()
    {
        var taskItem = new TaskItem
        {
            Id = 50,
            Name = "PTO Task",
            Category = TaskCategory.PTO,
            ProjectId = null,
            Project = null,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        var dto = taskItem.ToDto();

        dto.ProjectId.Should().BeNull();
        dto.ProjectName.Should().BeNull();
        dto.Category.Should().Be("PTO");
    }

    [Theory]
    [InlineData(TaskCategory.Project, "Project")]
    [InlineData(TaskCategory.PTO, "PTO")]
    [InlineData(TaskCategory.INC, "INC")]
    [InlineData(TaskCategory.SR, "SR")]
    [InlineData(TaskCategory.ME, "ME")]
    [InlineData(TaskCategory.AuditSOX, "AuditSOX")]
    [InlineData(TaskCategory.TrainingConference, "TrainingConference")]
    [InlineData(TaskCategory.AIAutomation, "AIAutomation")]
    [InlineData(TaskCategory.Other, "Other")]
    public void TaskItemToDto_MapsAllCategories(TaskCategory category, string expected)
    {
        var taskItem = new TaskItem
        {
            Id = 1,
            Name = "Test",
            Category = category,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        var dto = taskItem.ToDto();

        dto.Category.Should().Be(expected);
    }
}
