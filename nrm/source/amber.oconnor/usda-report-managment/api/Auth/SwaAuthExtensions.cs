using System.Security.Claims;

namespace UsdaReportManagement.Api.Auth;

public static class SwaAuthExtensions
{
    /// <summary>
    /// Extracts the authenticated user's identity from the current HttpContext.
    /// Returns null if the user is not authenticated or claims are missing.
    /// </summary>
    public static UserIdentity? GetUserIdentity(this HttpContext context)
    {
        var user = context.User;
        if (user?.Identity?.IsAuthenticated != true)
            return null;

        // UPN comes from the SWA 'preferred_username' claim, falling back to 'userDetails'
        var upn = user.FindFirstValue("preferred_username")
            ?? user.FindFirstValue("userDetails")
            ?? user.FindFirstValue(ClaimTypes.Email);

        // Display name from the SWA 'name' claim
        var displayName = user.FindFirstValue("name")
            ?? user.FindFirstValue(ClaimTypes.Name)
            ?? upn;

        if (string.IsNullOrWhiteSpace(upn))
            return null;

        return new UserIdentity(upn, displayName ?? upn);
    }
}
