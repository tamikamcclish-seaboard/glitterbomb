using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Infrastructure.Session;

public class SessionService : ISessionContext
{
    private readonly IHttpContextAccessor _httpContextAccessor;
    private readonly ISessionStore _sessionStore;

    public SessionService(IHttpContextAccessor httpContextAccessor, ISessionStore sessionStore)
    {
        _httpContextAccessor = httpContextAccessor;
        _sessionStore = sessionStore;
    }

    public string UserUpn =>
        _httpContextAccessor.HttpContext?.User.FindFirst(ClaimTypes.Name)?.Value ?? "unknown";

    public string? DisplayName =>
        _httpContextAccessor.HttpContext?.User.FindFirst(ClaimTypes.GivenName)?.Value
        ?? _httpContextAccessor.HttpContext?.User.FindFirst("name")?.Value;

    public string ActiveRole =>
        _sessionStore.GetActiveRole(UserUpn) ?? (Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Development" ? SessionConstants.Admin : SessionConstants.Viewer);

    public IReadOnlyList<string> EligibleRoles
    {
        get
        {
            // TODO: T013 — query ProjectMember table for user's roles across projects.
            // This stub returns all 3 roles until the DB is wired in. TEMPORARY.
            return _sessionStore.GetEligibleRoles(UserUpn) ?? SessionConstants.AllRoles;
        }
    }

    /// <inheritdoc />
    public bool CanReadProject(int projectId)
    {
        // TODO: T013 — check ProjectMember table for read access on this project.
        return true;
    }

    /// <inheritdoc />
    public bool CanWriteToProject(int projectId)
    {
        // TODO: T013 — check ProjectMember table for write access on this project.
        return ActiveRole is SessionConstants.Admin or SessionConstants.Member;
    }

    /// <inheritdoc />
    public bool IsAdminOnProject(int projectId)
    {
        // TODO: T013 — check ProjectMember table for Admin role on this specific project.
        return ActiveRole == SessionConstants.Admin;
    }

    /// <inheritdoc />
    public bool IsApplicationAdmin()
    {
        // TODO: T013 — check if user has Admin role on any project.
        return ActiveRole == SessionConstants.Admin;
    }

    /// <summary>
    /// Sets the user's active role for the current session.
    /// Not part of ISessionContext — called directly from SessionController.
    /// </summary>
    public Task SetActiveRoleAsync(string role)
    {
        if (!EligibleRoles.Contains(role))
        {
            throw new UnauthorizedAccessException("Role not eligible");
        }

        _sessionStore.SetActiveRole(UserUpn, role);
        return Task.CompletedTask;
    }
}
