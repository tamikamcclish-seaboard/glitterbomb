using System.Security.Claims;
using Award.Api.Auth;
using FluentAssertions;
using Microsoft.AspNetCore.Authorization;

namespace Award.Api.Tests.Auth;

public class RoleAuthorizationTests
{
    private readonly RoleRequirementHandler _handler = new();

    private static AuthorizationHandlerContext CreateContext(RoleRequirement requirement, params string[] roles)
    {
        var claims = roles.Select(r => new Claim(ClaimTypes.Role, r)).ToList();
        claims.Add(new Claim(ClaimTypes.NameIdentifier, "test-user"));
        var identity = new ClaimsIdentity(claims, "test");
        var principal = new ClaimsPrincipal(identity);
        return new AuthorizationHandlerContext(new[] { requirement }, principal, null);
    }

    [Fact]
    public async Task HRAdmin_AccessesHRAdminPolicy()
    {
        var requirement = new RoleRequirement(AppRoles.HRAdmin);
        var context = CreateContext(requirement, AppRoles.HRAdmin);

        await _handler.HandleAsync(context);

        context.HasSucceeded.Should().BeTrue();
    }

    [Fact]
    public async Task Manager_CannotAccessHRAdminPolicy()
    {
        var requirement = new RoleRequirement(AppRoles.HRAdmin);
        var context = CreateContext(requirement, AppRoles.Manager);

        await _handler.HandleAsync(context);

        context.HasSucceeded.Should().BeFalse();
    }

    [Fact]
    public async Task Payroll_AccessesPayrollPolicy()
    {
        var requirement = new RoleRequirement(AppRoles.HRAdmin, AppRoles.Payroll);
        var context = CreateContext(requirement, AppRoles.Payroll);

        await _handler.HandleAsync(context);

        context.HasSucceeded.Should().BeTrue();
    }

    [Fact]
    public async Task HRAdmin_AccessesPayrollPolicy()
    {
        var requirement = new RoleRequirement(AppRoles.HRAdmin, AppRoles.Payroll);
        var context = CreateContext(requirement, AppRoles.HRAdmin);

        await _handler.HandleAsync(context);

        context.HasSucceeded.Should().BeTrue();
    }

    [Fact]
    public async Task Employee_CannotAccessHRAdminPolicy()
    {
        var requirement = new RoleRequirement(AppRoles.HRAdmin);
        var context = CreateContext(requirement, AppRoles.Employee);

        await _handler.HandleAsync(context);

        context.HasSucceeded.Should().BeFalse();
    }

    [Fact]
    public async Task UnauthenticatedUser_FailsAllPolicies()
    {
        var requirement = new RoleRequirement(AppRoles.Employee);
        var principal = new ClaimsPrincipal(new ClaimsIdentity()); // not authenticated
        var context = new AuthorizationHandlerContext(new[] { requirement }, principal, null);

        await _handler.HandleAsync(context);

        context.HasSucceeded.Should().BeFalse();
    }
}
