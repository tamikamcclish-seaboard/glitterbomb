using FluentAssertions;
using Microsoft.Extensions.Logging;
using Microsoft.Graph;
using Microsoft.Graph.Models;
using Microsoft.Graph.Users;
using Microsoft.Graph.Users.Item;
using Microsoft.Graph.Users.Item.Manager;
using Microsoft.Kiota.Abstractions;
using Microsoft.Kiota.Abstractions.Serialization;
using NSubstitute;
using NSubstitute.ExceptionExtensions;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using StarLog.Api.Repositories;
using StarLog.Api.Services;
using Xunit;
using User = StarLog.Api.Models.User;
using GraphUser = Microsoft.Graph.Models.User;

namespace StarLog.Api.Tests.Services;

public class AdSyncServiceTests
{
    private readonly IUserRepository _userRepository;
    private readonly ILogger<AdSyncService> _logger;
    private readonly IRequestAdapter _requestAdapter;
    private readonly GraphServiceClient _graphClient;
    private readonly AdSyncService _sut;

    public AdSyncServiceTests()
    {
        _userRepository = Substitute.For<IUserRepository>();
        _logger = Substitute.For<ILogger<AdSyncService>>();
        _requestAdapter = Substitute.For<IRequestAdapter>();
        _graphClient = new GraphServiceClient(_requestAdapter);
        _sut = new AdSyncService(_userRepository, _logger, _graphClient);
    }

    private void SetupGraphUsersResponse(List<GraphUser> users)
    {
        var response = new UserCollectionResponse
        {
            Value = users,
            OdataNextLink = null
        };

        _requestAdapter.SendAsync(
            Arg.Any<RequestInformation>(),
            Arg.Any<ParsableFactory<UserCollectionResponse>>(),
            Arg.Any<Dictionary<string, ParsableFactory<IParsable>>>(),
            Arg.Any<CancellationToken>()
        ).Returns(response);
    }

    private void SetupManagerResponse(string userId, string? managerEntraId)
    {
        if (managerEntraId is not null)
        {
            var manager = new DirectoryObject { Id = managerEntraId };

            _requestAdapter.SendAsync(
                Arg.Is<RequestInformation>(ri => ri.UrlTemplate != null && ri.UrlTemplate.Contains("manager")),
                Arg.Any<ParsableFactory<DirectoryObject>>(),
                Arg.Any<Dictionary<string, ParsableFactory<IParsable>>>(),
                Arg.Any<CancellationToken>()
            ).Returns(manager);
        }
    }

    private static GraphUser CreateGraphUser(string id, string displayName, string email, bool enabled = true)
    {
        return new GraphUser
        {
            Id = id,
            DisplayName = displayName,
            Mail = email,
            AccountEnabled = enabled
        };
    }

    private static User CreateDbUser(int id, string entraObjectId, UserRole role = UserRole.Resource,
        ResourceType resourceType = ResourceType.FTE, bool isActive = true)
    {
        return new User
        {
            Id = id,
            EntraObjectId = entraObjectId,
            Email = $"{entraObjectId}@test.com",
            DisplayName = $"User {id}",
            Role = role,
            ResourceType = resourceType,
            IsActive = isActive,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
    }

    [Fact]
    public async Task SyncUsersFromAdAsync_CreatesNewUsers_WhenNotInDb()
    {
        // Arrange
        var graphUsers = new List<GraphUser>
        {
            CreateGraphUser("entra-new-1", "New User 1", "new1@test.com"),
            CreateGraphUser("entra-new-2", "New User 2", "new2@test.com")
        };
        SetupGraphUsersResponse(graphUsers);

        // No existing users in DB
        _userRepository.GetByEntraObjectIdsAsync(Arg.Any<List<string>>())
            .Returns(new List<User>());

        // After creation, return the created users for manager resolution
        _userRepository.GetByEntraObjectIdsAsync(Arg.Any<List<string>>())
            .Returns(
                new List<User>(), // first call — existing lookup
                new List<User>   // second call — post-create lookup
                {
                    CreateDbUser(100, "entra-new-1"),
                    CreateDbUser(101, "entra-new-2")
                });

        // Act
        var result = await _sut.SyncUsersFromAdAsync();

        // Assert
        result.Created.Should().Be(2);
        result.Total.Should().Be(2);
        await _userRepository.Received(1).AddRangeAsync(Arg.Is<List<User>>(list =>
            list.Count == 2 &&
            list.Any(u => u.EntraObjectId == "entra-new-1" && u.DisplayName == "New User 1") &&
            list.Any(u => u.EntraObjectId == "entra-new-2" && u.DisplayName == "New User 2")));
    }

    [Fact]
    public async Task SyncUsersFromAdAsync_PreservesRoleAndResourceType_WhenUpdatingExistingUsers()
    {
        // Arrange
        var graphUsers = new List<GraphUser>
        {
            CreateGraphUser("entra-existing", "Updated Name", "updated@test.com")
        };
        SetupGraphUsersResponse(graphUsers);

        var existingUser = CreateDbUser(1, "entra-existing", UserRole.Admin, ResourceType.CNTR);
        _userRepository.GetByEntraObjectIdsAsync(Arg.Any<List<string>>())
            .Returns(new List<User> { existingUser });

        // Act
        var result = await _sut.SyncUsersFromAdAsync();

        // Assert
        result.Updated.Should().Be(1);
        result.Created.Should().Be(0);

        // Role and ResourceType must be preserved (not reset)
        existingUser.Role.Should().Be(UserRole.Admin);
        existingUser.ResourceType.Should().Be(ResourceType.CNTR);

        // Display name and email should be updated
        existingUser.DisplayName.Should().Be("Updated Name");
        existingUser.Email.Should().Be("updated@test.com");
    }

    [Fact]
    public async Task SyncUsersFromAdAsync_DeactivatesUsers_WhenAccountDisabled()
    {
        // Arrange
        var graphUsers = new List<GraphUser>
        {
            CreateGraphUser("entra-disabled", "Disabled User", "disabled@test.com", enabled: false)
        };
        SetupGraphUsersResponse(graphUsers);

        var existingUser = CreateDbUser(1, "entra-disabled", isActive: true);
        _userRepository.GetByEntraObjectIdsAsync(Arg.Any<List<string>>())
            .Returns(new List<User> { existingUser });

        // Act
        var result = await _sut.SyncUsersFromAdAsync();

        // Assert
        existingUser.IsActive.Should().BeFalse();
    }

    [Fact]
    public async Task SyncUsersFromAdAsync_IndividualFailureDoesNotAbortSync()
    {
        // Arrange — two users, one will throw during processing
        var graphUsers = new List<GraphUser>
        {
            new GraphUser { Id = null, DisplayName = null, Mail = null, AccountEnabled = true }, // will throw on Id!
            CreateGraphUser("entra-ok", "OK User", "ok@test.com")
        };
        SetupGraphUsersResponse(graphUsers);

        _userRepository.GetByEntraObjectIdsAsync(Arg.Any<List<string>>())
            .Returns(new List<User>());

        // Act
        var result = await _sut.SyncUsersFromAdAsync();

        // Assert — sync should complete, errors captured
        result.Errors.Should().NotBeEmpty();
        result.Total.Should().Be(2);
    }

    [Fact]
    public async Task SyncUsersFromAdAsync_SyncResultDto_HasCorrectCounts()
    {
        // Arrange — mix of new and existing
        var graphUsers = new List<GraphUser>
        {
            CreateGraphUser("entra-new", "New User", "new@test.com"),
            CreateGraphUser("entra-existing", "Existing User", "existing@test.com"),
            CreateGraphUser("entra-disabled", "Disabled User", "disabled@test.com", enabled: false)
        };
        SetupGraphUsersResponse(graphUsers);

        var existingUser = CreateDbUser(1, "entra-existing");
        var disabledUser = CreateDbUser(2, "entra-disabled", isActive: true);
        _userRepository.GetByEntraObjectIdsAsync(Arg.Any<List<string>>())
            .Returns(
                new List<User> { existingUser, disabledUser },
                new List<User>
                {
                    existingUser,
                    disabledUser,
                    CreateDbUser(3, "entra-new")
                });

        // Act
        var result = await _sut.SyncUsersFromAdAsync();

        // Assert
        result.Total.Should().Be(3);
        result.Created.Should().Be(1);
        result.Updated.Should().Be(2);
        result.SyncedAt.Should().BeCloseTo(DateTime.UtcNow, TimeSpan.FromSeconds(5));
    }

    [Fact]
    public async Task SyncUsersFromAdAsync_HandlesEmptyGraphResponse()
    {
        // Arrange
        SetupGraphUsersResponse(new List<GraphUser>());
        _userRepository.GetByEntraObjectIdsAsync(Arg.Any<List<string>>())
            .Returns(new List<User>());

        // Act
        var result = await _sut.SyncUsersFromAdAsync();

        // Assert
        result.Total.Should().Be(0);
        result.Created.Should().Be(0);
        result.Updated.Should().Be(0);
        await _userRepository.DidNotReceive().AddRangeAsync(Arg.Any<List<User>>());
        await _userRepository.DidNotReceive().BulkUpdateAsync(Arg.Any<List<User>>());
    }

    [Fact]
    public async Task SyncUsersFromAdAsync_UsesMailOrUpn_ForEmail()
    {
        // Arrange — user with no Mail, only UserPrincipalName
        var graphUser = new GraphUser
        {
            Id = "entra-upn",
            DisplayName = "UPN User",
            Mail = null,
            UserPrincipalName = "upnuser@company.com",
            AccountEnabled = true
        };
        SetupGraphUsersResponse(new List<GraphUser> { graphUser });

        _userRepository.GetByEntraObjectIdsAsync(Arg.Any<List<string>>())
            .Returns(new List<User>());
        _userRepository.GetByEntraObjectIdsAsync(Arg.Any<List<string>>())
            .Returns(
                new List<User>(),
                new List<User> { CreateDbUser(1, "entra-upn") });

        // Act
        var result = await _sut.SyncUsersFromAdAsync();

        // Assert
        result.Created.Should().Be(1);
        await _userRepository.Received(1).AddRangeAsync(Arg.Is<List<User>>(list =>
            list[0].Email == "upnuser@company.com"));
    }
}
