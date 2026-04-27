namespace ProjectIssueTracker.Core.Users;

public interface IUserSearchService
{
    /// <summary>
    /// Search for AD users by display name or sAMAccountName prefix.
    /// Returns at most 10 results. Requires at least 2 characters.
    /// </summary>
    Task<IReadOnlyList<UserSearchResult>> SearchAsync(string query, CancellationToken cancellationToken = default);
}
