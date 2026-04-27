using System.Security.Claims;
using System.Text;
using System.Text.Json;

namespace WorkCockpit.Api.Middleware;

/// <summary>
/// Decodes the X-MS-CLIENT-PRINCIPAL header injected by Azure Static Web Apps
/// and populates HttpContext.User with a ClaimsPrincipal.
/// </summary>
public class SwaAuthMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<SwaAuthMiddleware> _logger;

    public SwaAuthMiddleware(RequestDelegate next, ILogger<SwaAuthMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        // Health endpoint is unauthenticated
        if (context.Request.Path.StartsWithSegments("/api/health"))
        {
            await _next(context);
            return;
        }

        var header = context.Request.Headers["X-MS-CLIENT-PRINCIPAL"].FirstOrDefault();

        if (string.IsNullOrWhiteSpace(header))
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsync("Unauthorized");
            return;
        }

        // Narrow the try/catch to header parsing only — downstream exceptions must not
        // be swallowed and converted to 401.
        bool headerValid;
        try
        {
            var decoded = Encoding.UTF8.GetString(Convert.FromBase64String(header));
            var principal = JsonSerializer.Deserialize<SwaPrincipal>(decoded,
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

            if (principal == null)
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                await context.Response.WriteAsync("Unauthorized");
                return;
            }

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, principal.UserId ?? string.Empty),
                new(ClaimTypes.Name, principal.UserDetails ?? string.Empty),
                new("identityProvider", principal.IdentityProvider ?? string.Empty)
            };

            foreach (var role in principal.UserRoles ?? [])
            {
                // Normalise to title-case so mock login entries ("executive") match policy roles ("Executive")
                var normalised = role.Length > 0
                    ? char.ToUpperInvariant(role[0]) + role[1..].ToLowerInvariant()
                    : role;
                claims.Add(new Claim(ClaimTypes.Role, normalised));
            }

            var identity = new ClaimsIdentity(claims, "SWA");
            context.User = new ClaimsPrincipal(identity);
            headerValid = true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to decode X-MS-CLIENT-PRINCIPAL header");
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsync("Unauthorized");
            return;
        }

        if (headerValid)
            await _next(context);
    }

    private sealed class SwaPrincipal
    {
        public string? UserId { get; set; }
        public string? UserDetails { get; set; }
        public string? IdentityProvider { get; set; }
        public List<string>? UserRoles { get; set; }
    }
}
