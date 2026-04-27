using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;

namespace Award.Api.Auth;

public static class AppRoles
{
    public const string HRAdmin = "HRAdmin";
    public const string Manager = "Manager";
    public const string Payroll = "Payroll";
    public const string Employee = "Employee";
}

public class RoleRequirement : IAuthorizationRequirement
{
    public string[] AllowedRoles { get; }
    public RoleRequirement(params string[] roles) => AllowedRoles = roles;
}

public class RoleRequirementHandler : AuthorizationHandler<RoleRequirement>
{
    protected override Task HandleRequirementAsync(AuthorizationHandlerContext context, RoleRequirement requirement)
    {
        if (context.User.Identity?.IsAuthenticated != true)
        {
            context.Fail();
            return Task.CompletedTask;
        }

        var userRoles = context.User.FindAll(ClaimTypes.Role).Select(c => c.Value);
        if (requirement.AllowedRoles.Any(r => userRoles.Contains(r, StringComparer.OrdinalIgnoreCase)))
        {
            context.Succeed(requirement);
        }

        return Task.CompletedTask;
    }
}
