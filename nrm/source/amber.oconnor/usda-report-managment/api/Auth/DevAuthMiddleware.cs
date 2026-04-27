using System.Security.Claims;

namespace UsdaReportManagement.Api.Auth;

/// <summary>
/// Development-only middleware that injects a mock SWA principal when
/// X-MS-CLIENT-PRINCIPAL header is absent. Allows local testing without SWA CLI.
/// Only active in the Development environment.
/// </summary>
public class DevAuthMiddleware(RequestDelegate next, IWebHostEnvironment env)
{
    private const string MockUpn = "dev.user@seaboardfoods.com";
    private const string MockDisplayName = "Dev User";

    public async Task InvokeAsync(HttpContext context)
    {
        if (env.IsDevelopment() && !context.Request.Headers.ContainsKey("X-MS-CLIENT-PRINCIPAL"))
        {
            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, "dev-user-id"),
                new("userDetails", MockUpn),
                new(ClaimTypes.Role, "authenticated"),
                new("name", MockDisplayName),
                new("preferred_username", MockUpn)
            };

            var identity = new ClaimsIdentity(claims, "DevAuth");
            context.User = new ClaimsPrincipal(identity);
        }

        await next(context);
    }
}
