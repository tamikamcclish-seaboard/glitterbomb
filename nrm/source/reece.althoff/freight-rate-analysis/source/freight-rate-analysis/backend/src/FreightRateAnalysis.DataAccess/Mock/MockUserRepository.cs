using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;

namespace FreightRateAnalysis.DataAccess.Mock;

/// <summary>
/// Phase 1 in-memory user repository.
/// Active list starts with 3 users; search pool has 6 candidates.
/// Mutations (add/remove) persist for the server process lifetime.
/// </summary>
public class MockUserRepository : IUserRepository
{
    // Active admin users — mutable per request lifetime
    private static readonly List<AppUser> _active = new()
    {
        new("user-001", "Reece Althoff", "reece.althoff@seaboardfoods.com", true),
        new("user-002", "Jane Smith",    "jane.smith@seaboardfoods.com",    true),
        new("user-003", "Bob Johnson",   "bob.johnson@seaboardfoods.com",   false),
    };

    // Full directory search pool (fixed — includes active users + searchable candidates)
    private static readonly IReadOnlyList<AppUser> _pool = new List<AppUser>
    {
        new("user-001", "Reece Althoff",  "reece.althoff@seaboardfoods.com",  true),
        new("user-002", "Jane Smith",     "jane.smith@seaboardfoods.com",     true),
        new("user-003", "Bob Johnson",    "bob.johnson@seaboardfoods.com",    false),
        new("user-004", "Alice Brown",    "alice.brown@seaboardfoods.com",    false),
        new("user-005", "Carlos Diaz",    "carlos.diaz@seaboardfoods.com",    false),
        new("user-006", "Diana Prince",   "diana.prince@seaboardfoods.com",   false),
    };

    public Task<IEnumerable<AppUser>> GetAllAsync() =>
        Task.FromResult<IEnumerable<AppUser>>(new List<AppUser>(_active));

    public Task<IEnumerable<AppUser>> SearchAsync(string query)
    {
        var q = query.ToLowerInvariant();
        var results = _pool
            .Where(u => u.DisplayName.ToLowerInvariant().Contains(q)
                     || u.Email.ToLowerInvariant().Contains(q))
            .ToList();
        return Task.FromResult<IEnumerable<AppUser>>(results);
    }

    public Task<AppUser?> AddAsync(string userId)
    {
        var user = _pool.FirstOrDefault(u => u.UserId == userId);
        if (user == null) return Task.FromResult<AppUser?>(null);

        // Add with isAdmin=false; do not duplicate
        if (!_active.Any(u => u.UserId == userId))
            _active.Add(user with { IsAdmin = false });

        return Task.FromResult<AppUser?>(user with { IsAdmin = false });
    }

    public Task RemoveAsync(string userId)
    {
        _active.RemoveAll(u => u.UserId == userId);
        return Task.CompletedTask;
    }
}
