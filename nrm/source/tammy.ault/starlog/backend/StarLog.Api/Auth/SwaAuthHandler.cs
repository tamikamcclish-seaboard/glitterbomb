using System.Security.Claims;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace StarLog.Api.Auth;

public class SwaAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
{
    public SwaAuthHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder) : base(options, logger, encoder) { }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        // Allow unauthenticated access to health and auth endpoints
        var path = Request.Path.Value ?? "";
        if (path.Equals("/api/health", StringComparison.OrdinalIgnoreCase) ||
            path.StartsWith("/.auth/", StringComparison.OrdinalIgnoreCase))
        {
            return Task.FromResult(AuthenticateResult.NoResult());
        }

        var header = Request.Headers["X-MS-CLIENT-PRINCIPAL"].FirstOrDefault();
        if (string.IsNullOrEmpty(header))
            return Task.FromResult(AuthenticateResult.NoResult());

        try
        {
            var decoded = Convert.FromBase64String(header);
            var json = Encoding.UTF8.GetString(decoded);
            var principal = JsonSerializer.Deserialize<ClientPrincipal>(json,
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

            if (principal is null || string.IsNullOrEmpty(principal.UserId))
                return Task.FromResult(AuthenticateResult.Fail("Invalid client principal."));

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, principal.UserId),
            };

            if (!string.IsNullOrEmpty(principal.UserDetails))
            {
                claims.Add(new Claim("preferred_username", principal.UserDetails));
                claims.Add(new Claim(ClaimTypes.Email, principal.UserDetails));
            }

            if (principal.Claims is not null)
            {
                foreach (var c in principal.Claims)
                    claims.Add(new Claim(c.Typ, c.Val));
            }

            if (principal.UserRoles is not null)
            {
                foreach (var role in principal.UserRoles.Where(r =>
                    !string.Equals(r, "anonymous", StringComparison.OrdinalIgnoreCase)))
                {
                    claims.Add(new Claim(ClaimTypes.Role, role));
                }
            }

            var identity = new ClaimsIdentity(claims, "SwaAuth");
            var ticket = new AuthenticationTicket(new ClaimsPrincipal(identity), "SwaAuth");
            return Task.FromResult(AuthenticateResult.Success(ticket));
        }
        catch (Exception ex)
        {
            return Task.FromResult(AuthenticateResult.Fail($"Failed to parse client principal: {ex.Message}"));
        }
    }

    private sealed class ClientPrincipal
    {
        public string IdentityProvider { get; set; } = "";
        public string UserId { get; set; } = "";
        public string UserDetails { get; set; } = "";
        public string[]? UserRoles { get; set; }
        public ClientPrincipalClaim[]? Claims { get; set; }
    }

    private sealed class ClientPrincipalClaim
    {
        public string Typ { get; set; } = "";
        public string Val { get; set; } = "";
    }
}
