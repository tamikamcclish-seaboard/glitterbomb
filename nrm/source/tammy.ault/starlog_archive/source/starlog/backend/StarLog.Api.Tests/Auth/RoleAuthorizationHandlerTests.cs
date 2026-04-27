using System.Security.Claims;
using FluentAssertions;
using Microsoft.AspNetCore.Authorization;
using StarLog.Api.Auth;
using Xunit;

namespace StarLog.Api.Tests.Auth;

public class RoleAuthorizationHandlerTests
{
    private static AuthorizationHandlerContext CreateContext(
        string requiredRole, params string[] userRoles)
    {
        var claims = userRoles.Select(r => new Claim(ClaimTypes.Role, r)).ToList();
        var identity = new ClaimsIdentity(claims, "Test");
        var user = new ClaimsPrincipal(identity);
        var requirement = new RoleRequirement(requiredRole);
        return new AuthorizationHandlerContext(new[] { requirement }, user, null);
    }

    private static AuthorizationHandlerContext CreateUnauthenticatedContext(string requiredRole)
    {
        var identity = new ClaimsIdentity(); // no auth type → unauthenticated
        var user = new ClaimsPrincipal(identity);
        var requirement = new RoleRequirement(requiredRole);
        return new AuthorizationHandlerContext(new[] { requirement }, user, null);
    }

    [Theory]
    [InlineData("Resource")]
    [InlineData("Manager")]
    [InlineData("Admin")]
    public async Task Admin_PassesAllRequirements(string requiredRole)
    {
        var handler = new RoleAuthorizationHandler();
        var context = CreateContext(requiredRole, "Admin");

        await handler.HandleAsync(context);

        context.HasSucceeded.Should().BeTrue();
    }

    [Theory]
    [InlineData("Resource", true)]
    [InlineData("Manager", true)]
    [InlineData("Admin", false)]
    public async Task Manager_PassesManagerAndResource_FailsAdmin(
        string requiredRole, bool shouldSucceed)
    {
        var handler = new RoleAuthorizationHandler();
        var context = CreateContext(requiredRole, "Manager");

        await handler.HandleAsync(context);

        context.HasSucceeded.Should().Be(shouldSucceed);
    }

    [Theory]
    [InlineData("Resource", true)]
    [InlineData("Manager", false)]
    [InlineData("Admin", false)]
    public async Task Resource_PassesResourceOnly(
        string requiredRole, bool shouldSucceed)
    {
        var handler = new RoleAuthorizationHandler();
        var context = CreateContext(requiredRole, "Resource");

        await handler.HandleAsync(context);

        context.HasSucceeded.Should().Be(shouldSucceed);
    }

    [Theory]
    [InlineData("Resource")]
    [InlineData("Manager")]
    [InlineData("Admin")]
    public async Task NoRoleClaims_FailsAllRequirements(string requiredRole)
    {
        var handler = new RoleAuthorizationHandler();
        var context = CreateContext(requiredRole); // no roles

        await handler.HandleAsync(context);

        context.HasSucceeded.Should().BeFalse();
    }

    [Fact]
    public async Task Unauthenticated_FailsAllRequirements()
    {
        var handler = new RoleAuthorizationHandler();
        var context = CreateUnauthenticatedContext("Resource");

        await handler.HandleAsync(context);

        context.HasSucceeded.Should().BeFalse();
    }
}
