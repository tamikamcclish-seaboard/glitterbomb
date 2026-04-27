namespace ProjectIssueTracker.Core.Session;

public interface ISessionStore
{
    string? GetActiveRole(string userUpn);
    void SetActiveRole(string userUpn, string role, TimeSpan? ttl = null);
    IReadOnlyList<string>? GetEligibleRoles(string userUpn);
    void SetEligibleRoles(string userUpn, IReadOnlyList<string> roles, TimeSpan? ttl = null);
    void Clear(string userUpn);
}
