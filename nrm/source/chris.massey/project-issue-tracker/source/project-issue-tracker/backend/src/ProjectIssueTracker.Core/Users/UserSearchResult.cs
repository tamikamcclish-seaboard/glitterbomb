namespace ProjectIssueTracker.Core.Users;

public sealed record UserSearchResult(
    string DisplayName,
    string Email,
    string UserPrincipalName);
