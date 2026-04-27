using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace StarLog.Api.Auth;

public class DevAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
{
    private readonly IConfiguration _configuration;

    public DevAuthHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder,
        IConfiguration configuration) : base(options, logger, encoder)
    {
        _configuration = configuration;
    }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        // Auto-authenticate as a configurable test user for local development.
        // SWA CLI handles real auth on port 4280 — this handler only applies
        // when hitting the backend directly (e.g., Swagger at 5296).
        var devUser = _configuration.GetSection("DevAuth");
        var userId = devUser["UserId"] ?? "00000000-0000-0000-0000-000000000001";
        var name = devUser["Name"] ?? "Dev User";
        var email = devUser["Email"] ?? "dev@localhost";
        var role = devUser["Role"] ?? "Admin";

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, userId),
            new("http://schemas.microsoft.com/identity/claims/objectidentifier", userId),
            new(ClaimTypes.Name, name),
            new("name", name),
            new(ClaimTypes.Email, email),
            new("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress", email),
            new(ClaimTypes.Role, role),
        };

        var identity = new ClaimsIdentity(claims, "Dev");
        var principal = new ClaimsPrincipal(identity);
        var ticket = new AuthenticationTicket(principal, "Dev");
        return Task.FromResult(AuthenticateResult.Success(ticket));
    }
}
