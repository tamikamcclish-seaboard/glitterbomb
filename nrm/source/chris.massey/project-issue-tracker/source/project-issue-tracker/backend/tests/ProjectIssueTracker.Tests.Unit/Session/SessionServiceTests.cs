using System.Security.Claims;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Caching.Memory;
using NSubstitute;
using ProjectIssueTracker.Core.Session;
using ProjectIssueTracker.Infrastructure.Session;

namespace ProjectIssueTracker.Tests.Unit.Session;

public class SessionServiceTests
{
    private static SessionService CreateService(
        string upn = "test@company.com",
        string? cachedActiveRole = null,
        IReadOnlyList<string>? cachedEligibleRoles = null)
    {
        var cache = new MemoryCache(new MemoryCacheOptions());
        var store = new MemoryCacheSessionStore(cache);

        if (cachedActiveRole != null)
            store.SetActiveRole(upn, cachedActiveRole);

        if (cachedEligibleRoles != null)
            store.SetEligibleRoles(upn, cachedEligibleRoles);

        var principal = new ClaimsPrincipal(
            new ClaimsIdentity([new Claim(ClaimTypes.Name, upn)]));

        var httpContext = new DefaultHttpContext { User = principal };

        var accessor = Substitute.For<IHttpContextAccessor>();
        accessor.HttpContext.Returns(httpContext);

        return new SessionService(accessor, store);
    }

    [Fact]
    public void UserUpn_ReturnsValueFromClaimsPrincipalNameClaim()
    {
        var service = CreateService(upn: "alice@company.com");

        service.UserUpn.Should().Be("alice@company.com");
    }

    [Fact]
    public void ActiveRole_WhenCached_ReturnsCachedValue()
    {
        var service = CreateService(cachedActiveRole: SessionConstants.Admin);

        service.ActiveRole.Should().Be(SessionConstants.Admin);
    }

    [Fact]
    public void ActiveRole_WhenNotCached_ReturnsViewer()
    {
        var service = CreateService();

        service.ActiveRole.Should().Be(SessionConstants.Viewer);
    }

    [Fact]
    public void EligibleRoles_ReturnsAllThreeRoles()
    {
        var service = CreateService();

        service.EligibleRoles.Should().BeEquivalentTo(SessionConstants.AllRoles);
    }

    [Fact]
    public async Task SetActiveRoleAsync_WithEligibleRole_SetsRoleInStore()
    {
        var service = CreateService();

        await service.SetActiveRoleAsync(SessionConstants.Member);

        service.ActiveRole.Should().Be(SessionConstants.Member);
    }

    [Fact]
    public async Task SetActiveRoleAsync_WithIneligibleRole_ThrowsUnauthorizedAccessException()
    {
        var service = CreateService();

        var act = async () => await service.SetActiveRoleAsync("SuperAdmin");

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public void CanWriteToProject_WhenAdmin_ReturnsTrue()
    {
        var service = CreateService(cachedActiveRole: SessionConstants.Admin);

        service.CanWriteToProject(1).Should().BeTrue();
    }

    [Fact]
    public void CanWriteToProject_WhenMember_ReturnsTrue()
    {
        var service = CreateService(cachedActiveRole: SessionConstants.Member);

        service.CanWriteToProject(1).Should().BeTrue();
    }

    [Fact]
    public void CanWriteToProject_WhenViewer_ReturnsFalse()
    {
        var service = CreateService(cachedActiveRole: SessionConstants.Viewer);

        service.CanWriteToProject(1).Should().BeFalse();
    }

    [Fact]
    public void IsAdminOnProject_WhenAdmin_ReturnsTrue()
    {
        var service = CreateService(cachedActiveRole: SessionConstants.Admin);

        service.IsAdminOnProject(1).Should().BeTrue();
    }

    [Fact]
    public void IsAdminOnProject_WhenMember_ReturnsFalse()
    {
        var service = CreateService(cachedActiveRole: SessionConstants.Member);

        service.IsAdminOnProject(1).Should().BeFalse();
    }

    [Fact]
    public void IsApplicationAdmin_WhenAdmin_ReturnsTrue()
    {
        var service = CreateService(cachedActiveRole: SessionConstants.Admin);

        service.IsApplicationAdmin().Should().BeTrue();
    }

    [Fact]
    public void IsApplicationAdmin_WhenViewer_ReturnsFalse()
    {
        var service = CreateService(cachedActiveRole: SessionConstants.Viewer);

        service.IsApplicationAdmin().Should().BeFalse();
    }
}
