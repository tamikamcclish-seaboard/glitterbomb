using System.DirectoryServices.Protocols;
using System.Net;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using ProjectIssueTracker.Core.Users;

namespace ProjectIssueTracker.Infrastructure.Users;

public sealed class LdapUserSearchService : IUserSearchService
{
    private readonly LdapOptions _options;
    private readonly ILogger<LdapUserSearchService> _logger;

    public LdapUserSearchService(IOptions<LdapOptions> options, ILogger<LdapUserSearchService> logger)
    {
        _options = options.Value;
        _logger = logger;
    }

    public async Task<IReadOnlyList<UserSearchResult>> SearchAsync(string query, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(query) || query.Length < 2)
            return [];

        return await Task.Run(() => ExecuteSearch(query), cancellationToken);
    }

    private IReadOnlyList<UserSearchResult> ExecuteSearch(string query)
    {
        // Sanitise query — remove LDAP filter special characters to prevent injection
        var safeQuery = SanitiseLdapValue(query);

        using var connection = new LdapConnection(_options.Server);
        connection.SessionOptions.ProtocolVersion = 3;
        connection.AuthType = AuthType.Negotiate;   // Windows Integrated Auth — no password
        connection.Bind();                          // binds as current Windows user

        // Search for users whose displayName OR sAMAccountName starts with the query
        var filter = $"(&(objectClass=user)(objectCategory=person)(|(displayName={safeQuery}*)(sAMAccountName={safeQuery}*)))";

        var request = new SearchRequest(
            _options.SearchBase,
            filter,
            SearchScope.Subtree,
            "displayName", "mail", "userPrincipalName", "sAMAccountName");

        // Limit results to 10
        request.Controls.Add(new PageResultRequestControl(10) { IsCritical = false });

        var response = (SearchResponse)connection.SendRequest(request);

        var results = new List<UserSearchResult>();
        foreach (SearchResultEntry entry in response.Entries)
        {
            var displayName = GetAttribute(entry, "displayName");
            var mail = GetAttribute(entry, "mail");
            var upn = GetAttribute(entry, "userPrincipalName");
            var sam = GetAttribute(entry, "sAMAccountName");

            // UPN may be null in some AD setups — fall back to mail then sAMAccountName@domain
            var effectiveUpn = upn
                ?? mail
                ?? (sam != null ? $"{sam}@{_options.DefaultDomain}" : null);

            if (displayName == null || effectiveUpn == null) continue;

            results.Add(new UserSearchResult(
                DisplayName: displayName,
                Email: mail ?? effectiveUpn,
                UserPrincipalName: effectiveUpn));
        }

        return results;

        static string? GetAttribute(SearchResultEntry entry, string name)
        {
            if (!entry.Attributes.Contains(name)) return null;
            var values = entry.Attributes[name].GetValues(typeof(string));
            return values.Length > 0 ? values[0] as string : null;
        }
    }

    /// <summary>
    /// Removes LDAP filter injection characters: \ * ( ) NUL /
    /// </summary>
    private static string SanitiseLdapValue(string value) =>
        value
            .Replace("\\", string.Empty)
            .Replace("*",  string.Empty)
            .Replace("(",  string.Empty)
            .Replace(")",  string.Empty)
            .Replace("\0", string.Empty)
            .Replace("/",  string.Empty)
            .Trim();
}
