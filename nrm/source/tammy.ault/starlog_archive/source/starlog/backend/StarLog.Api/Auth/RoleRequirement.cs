using Microsoft.AspNetCore.Authorization;

namespace StarLog.Api.Auth;

/// <summary>
/// Authorization requirement that demands the user hold at least the specified role.
/// Role hierarchy: Admin > Manager > Resource.
/// </summary>
public class RoleRequirement : IAuthorizationRequirement
{
    public string RequiredRole { get; }

    public RoleRequirement(string requiredRole)
    {
        RequiredRole = requiredRole;
    }
}
