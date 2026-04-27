using Microsoft.Extensions.Caching.Memory;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Infrastructure.Session;

public class MemoryCacheSessionStore : ISessionStore
{
    private static readonly TimeSpan ActiveRoleTtl = TimeSpan.FromHours(8);
    private static readonly TimeSpan EligibleRolesTtl = TimeSpan.FromMinutes(5);

    private readonly IMemoryCache _cache;

    public MemoryCacheSessionStore(IMemoryCache cache)
    {
        _cache = cache;
    }

    public string? GetActiveRole(string userUpn)
        => _cache.TryGetValue(ActiveRoleKey(userUpn), out string? role) ? role : null;

    public void SetActiveRole(string userUpn, string role, TimeSpan? ttl = null)
        => _cache.Set(ActiveRoleKey(userUpn), role, ttl ?? ActiveRoleTtl);

    public IReadOnlyList<string>? GetEligibleRoles(string userUpn)
        => _cache.TryGetValue(EligibleRolesKey(userUpn), out IReadOnlyList<string>? roles) ? roles : null;

    public void SetEligibleRoles(string userUpn, IReadOnlyList<string> roles, TimeSpan? ttl = null)
        => _cache.Set(EligibleRolesKey(userUpn), roles, ttl ?? EligibleRolesTtl);

    public void Clear(string userUpn)
    {
        _cache.Remove(ActiveRoleKey(userUpn));
        _cache.Remove(EligibleRolesKey(userUpn));
    }

    private static string ActiveRoleKey(string userUpn) => $"session:{userUpn}:activeRole";
    private static string EligibleRolesKey(string userUpn) => $"session:{userUpn}:eligibleRoles";
}
