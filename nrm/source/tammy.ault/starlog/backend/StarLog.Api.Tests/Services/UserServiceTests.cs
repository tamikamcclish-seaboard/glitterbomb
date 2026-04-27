using System.Security.Claims;
using FluentAssertions;
using NSubstitute;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using StarLog.Api.DTOs.Users;
using StarLog.Api.Repositories;
using StarLog.Api.Services;
using Xunit;

namespace StarLog.Api.Tests.Services;

public class UserServiceTests
{
    private readonly IUserRepository _userRepository;
    private readonly UserService _sut;

    public UserServiceTests()
    {
        _userRepository = Substitute.For<IUserRepository>();
        _sut = new UserService(_userRepository);
    }

    private static ClaimsPrincipal CreatePrincipal(string objectId)
    {
        var claims = new[]
        {
            new Claim("http://schemas.microsoft.com/identity/claims/objectidentifier", objectId)
        };
        return new ClaimsPrincipal(new ClaimsIdentity(claims, "Test"));
    }

    private static User CreateUser(int id, string entraObjectId, UserRole role, int? managerId = null)
    {
        return new User
        {
            Id = id,
            EntraObjectId = entraObjectId,
            Email = $"user{id}@test.com",
            DisplayName = $"User {id}",
            Role = role,
            ResourceType = ResourceType.FTE,
            ManagerId = managerId,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
    }

    // ── GetCurrentUserAsync ──

    [Fact]
    public async Task GetCurrentUserAsync_ReturnsCurrentUser_WithCorrectPermissions_ForAdmin()
    {
        var user = CreateUser(1, "obj-1", UserRole.Admin);
        _userRepository.GetByEntraObjectIdAsync("obj-1").Returns(user);
        var principal = CreatePrincipal("obj-1");

        var result = await _sut.GetCurrentUserAsync(principal);

        result.Should().NotBeNull();
        result!.Id.Should().Be(1);
        result.Role.Should().Be("Admin");
        result.Permissions.Should().Contain("admin:users");
        result.Permissions.Should().Contain("admin:projects");
        result.Permissions.Should().Contain("admin:tasks");
        result.Permissions.Should().Contain("admin:settings");
        result.Permissions.Should().Contain("time-entry:team:view");
    }

    [Fact]
    public async Task GetCurrentUserAsync_ReturnsCurrentUser_WithCorrectPermissions_ForManager()
    {
        var user = CreateUser(2, "obj-2", UserRole.Manager);
        _userRepository.GetByEntraObjectIdAsync("obj-2").Returns(user);
        var principal = CreatePrincipal("obj-2");

        var result = await _sut.GetCurrentUserAsync(principal);

        result.Should().NotBeNull();
        result!.Role.Should().Be("Manager");
        result.Permissions.Should().Contain("time-entry:team:view");
        result.Permissions.Should().Contain("time-entry:team:approve");
        result.Permissions.Should().Contain("reports:team");
        result.Permissions.Should().NotContain("admin:users");
    }

    [Fact]
    public async Task GetCurrentUserAsync_ReturnsCurrentUser_WithCorrectPermissions_ForResource()
    {
        var user = CreateUser(3, "obj-3", UserRole.Resource);
        _userRepository.GetByEntraObjectIdAsync("obj-3").Returns(user);
        var principal = CreatePrincipal("obj-3");

        var result = await _sut.GetCurrentUserAsync(principal);

        result.Should().NotBeNull();
        result!.Role.Should().Be("Resource");
        result.Permissions.Should().Contain("time-entry:own");
        result.Permissions.Should().Contain("reports:own");
        result.Permissions.Should().NotContain("time-entry:team:view");
        result.Permissions.Should().NotContain("admin:users");
    }

    [Fact]
    public async Task GetCurrentUserAsync_ReturnsNull_WhenUserNotFound()
    {
        _userRepository.GetByEntraObjectIdAsync("unknown").Returns((User?)null);
        var principal = CreatePrincipal("unknown");

        var result = await _sut.GetCurrentUserAsync(principal);

        result.Should().BeNull();
    }

    [Fact]
    public async Task GetCurrentUserAsync_ReturnsNull_WhenNoClaims()
    {
        var principal = new ClaimsPrincipal(new ClaimsIdentity());

        var result = await _sut.GetCurrentUserAsync(principal);

        result.Should().BeNull();
    }

    // ── GetUsersAsync ──

    [Fact]
    public async Task GetUsersAsync_AdminSeesAll()
    {
        var admin = CreateUser(1, "admin-obj", UserRole.Admin);
        var allUsers = new List<User>
        {
            admin,
            CreateUser(2, "obj-2", UserRole.Manager),
            CreateUser(3, "obj-3", UserRole.Resource)
        };
        _userRepository.GetByEntraObjectIdAsync("admin-obj").Returns(admin);
        _userRepository.GetAllAsync().Returns(allUsers);
        var principal = CreatePrincipal("admin-obj");

        var result = await _sut.GetUsersAsync(principal);

        result.Should().HaveCount(3);
    }

    [Fact]
    public async Task GetUsersAsync_ManagerSeesDirectReports()
    {
        var manager = CreateUser(1, "mgr-obj", UserRole.Manager);
        var directReports = new List<User>
        {
            CreateUser(2, "obj-2", UserRole.Resource, managerId: 1),
            CreateUser(3, "obj-3", UserRole.Resource, managerId: 1)
        };
        _userRepository.GetByEntraObjectIdAsync("mgr-obj").Returns(manager);
        _userRepository.GetByManagerIdAsync(1).Returns(directReports);
        var principal = CreatePrincipal("mgr-obj");

        var result = await _sut.GetUsersAsync(principal);

        result.Should().HaveCount(2);
        result.Should().AllSatisfy(u => u.ManagerId.Should().Be(1));
    }

    [Fact]
    public async Task GetUsersAsync_ResourceSeesOnlySelf()
    {
        var resource = CreateUser(5, "res-obj", UserRole.Resource);
        _userRepository.GetByEntraObjectIdAsync("res-obj").Returns(resource);
        var principal = CreatePrincipal("res-obj");

        var result = await _sut.GetUsersAsync(principal);

        result.Should().HaveCount(1);
        result[0].Id.Should().Be(5);
    }

    [Fact]
    public async Task GetUsersAsync_ReturnsEmpty_WhenUserNotFound()
    {
        _userRepository.GetByEntraObjectIdAsync("unknown").Returns((User?)null);
        var principal = CreatePrincipal("unknown");

        var result = await _sut.GetUsersAsync(principal);

        result.Should().BeEmpty();
    }

    // ── UpdateUserRoleAsync ──

    [Fact]
    public async Task UpdateUserRoleAsync_Success()
    {
        var admin = CreateUser(1, "admin-obj", UserRole.Admin);
        var target = CreateUser(2, "obj-2", UserRole.Resource);
        _userRepository.GetByEntraObjectIdAsync("admin-obj").Returns(admin);
        _userRepository.GetByIdAsync(2).Returns(target);
        var principal = CreatePrincipal("admin-obj");
        var dto = new UpdateUserRoleDto { Role = "Manager" };

        var result = await _sut.UpdateUserRoleAsync(2, dto, principal);

        result.Should().NotBeNull();
        result!.Role.Should().Be("Manager");
        await _userRepository.Received(1).UpdateAsync(Arg.Is<User>(u => u.Role == UserRole.Manager));
    }

    [Fact]
    public async Task UpdateUserRoleAsync_BlocksSelfChange()
    {
        var admin = CreateUser(1, "admin-obj", UserRole.Admin);
        _userRepository.GetByEntraObjectIdAsync("admin-obj").Returns(admin);
        var principal = CreatePrincipal("admin-obj");
        var dto = new UpdateUserRoleDto { Role = "Resource" };

        var result = await _sut.UpdateUserRoleAsync(1, dto, principal);

        result.Should().BeNull();
        await _userRepository.DidNotReceive().UpdateAsync(Arg.Any<User>());
    }

    [Fact]
    public async Task UpdateUserRoleAsync_ReturnsNull_WhenTargetNotFound()
    {
        var admin = CreateUser(1, "admin-obj", UserRole.Admin);
        _userRepository.GetByEntraObjectIdAsync("admin-obj").Returns(admin);
        _userRepository.GetByIdAsync(99).Returns((User?)null);
        var principal = CreatePrincipal("admin-obj");
        var dto = new UpdateUserRoleDto { Role = "Manager" };

        var result = await _sut.UpdateUserRoleAsync(99, dto, principal);

        result.Should().BeNull();
    }

    [Fact]
    public async Task UpdateUserRoleAsync_ReturnsNull_WhenCallerNotFound()
    {
        _userRepository.GetByEntraObjectIdAsync("unknown").Returns((User?)null);
        var principal = CreatePrincipal("unknown");
        var dto = new UpdateUserRoleDto { Role = "Manager" };

        var result = await _sut.UpdateUserRoleAsync(2, dto, principal);

        result.Should().BeNull();
    }

    // ── UpdateUserManagerAsync ──

    [Fact]
    public async Task UpdateUserManagerAsync_Success()
    {
        var target = CreateUser(2, "obj-2", UserRole.Resource);
        var manager = CreateUser(3, "obj-3", UserRole.Manager);
        var updatedTarget = CreateUser(2, "obj-2", UserRole.Resource, managerId: 3);
        updatedTarget.Manager = manager;

        _userRepository.GetByIdAsync(2).Returns(target, updatedTarget);
        _userRepository.GetByIdAsync(3).Returns(manager);
        var dto = new UpdateUserManagerDto { ManagerId = 3 };

        var result = await _sut.UpdateUserManagerAsync(2, dto);

        result.Should().NotBeNull();
        result!.ManagerId.Should().Be(3);
        await _userRepository.Received(1).UpdateAsync(Arg.Is<User>(u => u.ManagerId == 3));
    }

    [Fact]
    public async Task UpdateUserManagerAsync_ReturnsNull_WhenTargetNotFound()
    {
        _userRepository.GetByIdAsync(99).Returns((User?)null);
        var dto = new UpdateUserManagerDto { ManagerId = 3 };

        var result = await _sut.UpdateUserManagerAsync(99, dto);

        result.Should().BeNull();
    }

    [Fact]
    public async Task UpdateUserManagerAsync_ReturnsNull_WhenManagerNotFound()
    {
        var target = CreateUser(2, "obj-2", UserRole.Resource);
        _userRepository.GetByIdAsync(2).Returns(target);
        _userRepository.GetByIdAsync(99).Returns((User?)null);
        var dto = new UpdateUserManagerDto { ManagerId = 99 };

        var result = await _sut.UpdateUserManagerAsync(2, dto);

        result.Should().BeNull();
    }

    [Fact]
    public async Task UpdateUserManagerAsync_ReturnsNull_WhenManagerIsInactive()
    {
        var target = CreateUser(2, "obj-2", UserRole.Resource);
        var inactiveManager = CreateUser(3, "obj-3", UserRole.Manager);
        inactiveManager.IsActive = false;

        _userRepository.GetByIdAsync(2).Returns(target);
        _userRepository.GetByIdAsync(3).Returns(inactiveManager);
        var dto = new UpdateUserManagerDto { ManagerId = 3 };

        var result = await _sut.UpdateUserManagerAsync(2, dto);

        result.Should().BeNull();
        await _userRepository.DidNotReceive().UpdateAsync(Arg.Any<User>());
    }
}
