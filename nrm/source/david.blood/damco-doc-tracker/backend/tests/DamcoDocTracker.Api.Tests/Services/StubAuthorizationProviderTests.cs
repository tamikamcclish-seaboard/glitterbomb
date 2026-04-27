using DamcoDocTracker.Api.Services;
using Microsoft.AspNetCore.Hosting;
using NSubstitute;

namespace DamcoDocTracker.Api.Tests.Services;

[Trait("Category", "Unit")]
public class StubAuthorizationProviderTests : IDisposable
{
    private readonly string _tempDir;

    private const string RolesJson = """
    {
      "roles": [
        {
          "name": "document-manager",
          "members": ["manager@seaboardfoods.com"],
          "permissions": ["read", "create", "update-status", "comment"]
        },
        {
          "name": "team-viewer",
          "groups": [],
          "permissions": ["read", "comment"]
        }
      ],
      "defaultPermissions": ["read", "comment"]
    }
    """;

    public StubAuthorizationProviderTests()
    {
        _tempDir = Path.Combine(Path.GetTempPath(), $"StubAuthTests_{Guid.NewGuid()}");
        Directory.CreateDirectory(_tempDir);
    }

    public void Dispose()
    {
        if (Directory.Exists(_tempDir))
            Directory.Delete(_tempDir, true);
    }

    private StubAuthorizationProvider CreateProvider(string? rolesJson = null)
    {
        if (rolesJson is not null)
            File.WriteAllText(Path.Combine(_tempDir, "roles.json"), rolesJson);

        var env = Substitute.For<IWebHostEnvironment>();
        env.ContentRootPath.Returns(_tempDir);
        return new StubAuthorizationProvider(env);
    }

    [Fact]
    public void GetPermissions_ReturnsManagerPermissions_ForConfiguredMember()
    {
        var provider = CreateProvider(RolesJson);

        var permissions = provider.GetPermissions("manager@seaboardfoods.com");

        Assert.Equal(4, permissions.Count);
        Assert.Contains("read", permissions);
        Assert.Contains("create", permissions);
        Assert.Contains("update-status", permissions);
        Assert.Contains("comment", permissions);
    }

    [Fact]
    public void GetPermissions_ReturnsDefaultPermissions_ForUnknownUser()
    {
        var provider = CreateProvider(RolesJson);

        var permissions = provider.GetPermissions("viewer@seaboardfoods.com");

        Assert.Equal(2, permissions.Count);
        Assert.Contains("read", permissions);
        Assert.Contains("comment", permissions);
    }

    [Fact]
    public void IsAuthorized_ReturnsTrue_ForManagerWithPermittedAction()
    {
        var provider = CreateProvider(RolesJson);

        Assert.True(provider.IsAuthorized("manager@seaboardfoods.com", "create"));
        Assert.True(provider.IsAuthorized("manager@seaboardfoods.com", "update-status"));
        Assert.True(provider.IsAuthorized("manager@seaboardfoods.com", "read"));
        Assert.True(provider.IsAuthorized("manager@seaboardfoods.com", "comment"));
    }

    [Fact]
    public void IsAuthorized_ReturnsFalse_ForViewerOnRestrictedAction()
    {
        var provider = CreateProvider(RolesJson);

        Assert.False(provider.IsAuthorized("viewer@seaboardfoods.com", "create"));
        Assert.False(provider.IsAuthorized("viewer@seaboardfoods.com", "update-status"));
    }

    [Fact]
    public void IsAuthorized_CaseInsensitiveEmailMatch()
    {
        var provider = CreateProvider(RolesJson);

        Assert.True(provider.IsAuthorized("MANAGER@SEABOARDFOODS.COM", "create"));
        Assert.True(provider.IsAuthorized("Manager@SeaboardFoods.com", "update-status"));
    }

    [Fact]
    public void GetPermissions_ReturnsDefaults_WhenRolesFileNotFound()
    {
        var provider = CreateProvider(); // no roles.json written

        var permissions = provider.GetPermissions("anyone@test.com");

        Assert.Equal(2, permissions.Count);
        Assert.Contains("read", permissions);
        Assert.Contains("comment", permissions);
    }
}
