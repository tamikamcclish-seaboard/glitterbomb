using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace Award.Api.Auth;

public class SwaAuthOptions : AuthenticationSchemeOptions { }

public class SwaAuthHandler : AuthenticationHandler<SwaAuthOptions>
{
    public const string SchemeName = "SwaAuth";

    public SwaAuthHandler(
        IOptionsMonitor<SwaAuthOptions> options,
        ILoggerFactory logger,
        System.Text.Encodings.Web.UrlEncoder encoder) : base(options, logger, encoder) { }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var header = Request.Headers["X-MS-CLIENT-PRINCIPAL"].FirstOrDefault();
        if (string.IsNullOrEmpty(header))
            return Task.FromResult(AuthenticateResult.NoResult());

        try
        {
            var decoded = Convert.FromBase64String(header);
            var json = Encoding.UTF8.GetString(decoded);
            var principal = JsonSerializer.Deserialize<SwaClientPrincipal>(json, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (principal == null || string.IsNullOrEmpty(principal.UserId))
                return Task.FromResult(AuthenticateResult.Fail("Invalid client principal"));

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, principal.UserId),
                new(ClaimTypes.Name, principal.UserDetails ?? principal.UserId),
                new("idp", principal.IdentityProvider ?? "aad")
            };

            if (principal.UserRoles != null)
            {
                foreach (var role in principal.UserRoles.Where(r =>
                    !string.Equals(r, "anonymous", StringComparison.OrdinalIgnoreCase) &&
                    !string.Equals(r, "authenticated", StringComparison.OrdinalIgnoreCase)))
                {
                    claims.Add(new Claim(ClaimTypes.Role, role));
                }
            }

            if (principal.Claims != null)
            {
                foreach (var c in principal.Claims)
                {
                    if (!string.IsNullOrEmpty(c.Typ) && !string.IsNullOrEmpty(c.Val))
                        claims.Add(new Claim(c.Typ, c.Val));
                }
            }

            var identity = new ClaimsIdentity(claims, SchemeName);
            var ticket = new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName);
            return Task.FromResult(AuthenticateResult.Success(ticket));
        }
        catch (Exception ex)
        {
            return Task.FromResult(AuthenticateResult.Fail($"Failed to parse client principal: {ex.Message}"));
        }
    }
}

public class SwaClientPrincipal
{
    public string? IdentityProvider { get; set; }
    public string UserId { get; set; } = string.Empty;
    public string? UserDetails { get; set; }
    public IEnumerable<string>? UserRoles { get; set; }
    public IEnumerable<SwaClientPrincipalClaim>? Claims { get; set; }
}

public class SwaClientPrincipalClaim
{
    public string? Typ { get; set; }
    public string? Val { get; set; }
}
