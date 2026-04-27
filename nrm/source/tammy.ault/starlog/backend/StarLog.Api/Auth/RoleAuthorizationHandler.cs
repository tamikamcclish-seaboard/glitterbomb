using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;

namespace StarLog.Api.Auth;

/// <summary>
/// Pluggable role authorization handler implementing hierarchical role checks.
/// Role hierarchy: Admin > Manager > Resource.
/// Admin can access everything; Manager can access Manager + Resource routes;
/// Resource can access Resource routes only.
/// </summary>
public class RoleAuthorizationHandler : AuthorizationHandler<RoleRequirement>
{
    private static readonly Dictionary<string, int> RoleHierarchy = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Resource"] = 1,
        ["Manager"] = 2,
        ["Admin"] = 3,
    };

    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context, RoleRequirement requirement)
    {
        if (context.User.Identity?.IsAuthenticated != true)
            return Task.CompletedTask;

        var userRoles = context.User.FindAll(ClaimTypes.Role)
            .Select(c => c.Value)
            .ToList();

        if (!RoleHierarchy.TryGetValue(requirement.RequiredRole, out var requiredLevel))
            return Task.CompletedTask;

        var userMaxLevel = userRoles
            .Where(r => RoleHierarchy.ContainsKey(r))
            .Select(r => RoleHierarchy[r])
            .DefaultIfEmpty(0)
            .Max();

        if (userMaxLevel >= requiredLevel)
            context.Succeed(requirement);

        return Task.CompletedTask;
    }
}
