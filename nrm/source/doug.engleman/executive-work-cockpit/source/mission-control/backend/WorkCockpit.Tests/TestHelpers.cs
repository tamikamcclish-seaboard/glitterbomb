using System.Text;
using System.Text.Json;

namespace WorkCockpit.Tests;

/// <summary>
/// Shared helpers reused across all test classes.
/// </summary>
public static class TestHelpers
{
    /// <summary>
    /// Builds a Base64-encoded X-MS-CLIENT-PRINCIPAL header value matching the
    /// SWA format that SwaAuthMiddleware expects.
    /// </summary>
    public static string BuildPrincipalHeader(string userId, string userDetails, string[] roles)
    {
        var obj = new
        {
            userId,
            userDetails,
            identityProvider = "aad",
            userRoles = roles,
        };
        var json = JsonSerializer.Serialize(obj);
        return Convert.ToBase64String(Encoding.UTF8.GetBytes(json));
    }

    public static HttpRequestMessage AuthRequest(
        HttpMethod method, string url,
        string userId = "exec1", string email = "exec@co.com",
        string[]? roles = null)
    {
        var req = new HttpRequestMessage(method, url);
        req.Headers.Add("X-MS-CLIENT-PRINCIPAL",
            BuildPrincipalHeader(userId, email, roles ?? ["Executive"]));
        return req;
    }
}
