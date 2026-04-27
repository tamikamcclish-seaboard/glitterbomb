namespace DamcoDocTracker.Api.Services;

public interface IAuthorizationProvider
{
    bool IsAuthorized(string userEmail, string action, string? resource = null);
    IReadOnlyList<string> GetPermissions(string userEmail);
}
