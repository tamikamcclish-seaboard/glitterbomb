using System.Security.Claims;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ProjectIssueTracker.Api.Authentication;

public class SwaAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
{
    public const string SchemeName = "SwaAuth";

    private const string HeaderName = "X-MS-CLIENT-PRINCIPAL";

    private const string DevDefaultUpn = "chris.massey@seaboardfoods.com";
    private const string DevDefaultName = "Chris Massey";

    public SwaAuthHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder)
        : base(options, logger, encoder)
    {
    }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue(HeaderName, out var headerValues) ||
            string.IsNullOrEmpty(headerValues.FirstOrDefault()))
        {
            if (Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Development")
                return Task.FromResult(BuildDevTicket());
            return Task.FromResult(AuthenticateResult.NoResult());
        }

        var headerValue = headerValues.First()!;

        byte[] decoded;
        try
        {
            decoded = Convert.FromBase64String(headerValue);
        }
        catch (FormatException)
        {
            return Task.FromResult(AuthenticateResult.Fail("Malformed X-MS-CLIENT-PRINCIPAL"));
        }

        ClientPrincipal? clientPrincipal;
        try
        {
            clientPrincipal = JsonSerializer.Deserialize<ClientPrincipal>(decoded);
        }
        catch (JsonException ex)
        {
            return Task.FromResult(AuthenticateResult.Fail($"Failed to parse X-MS-CLIENT-PRINCIPAL: {ex.Message}"));
        }

        if (clientPrincipal is null)
        {
            return Task.FromResult(AuthenticateResult.Fail("X-MS-CLIENT-PRINCIPAL deserialised to null"));
        }

        var upn = clientPrincipal.Claims
            .FirstOrDefault(c => c.Type == "preferred_username")?.Value;

        if (string.IsNullOrEmpty(upn))
        {
            return Task.FromResult(AuthenticateResult.Fail("Missing UPN claim"));
        }

        var claims = new List<Claim>(clientPrincipal.Claims.Count + 1);
        foreach (var c in clientPrincipal.Claims)
        {
            claims.Add(new Claim(c.Type, c.Value));
        }
        claims.Add(new Claim(ClaimTypes.Name, upn));

        var identity = new ClaimsIdentity(claims, Scheme.Name);
        var principal = new ClaimsPrincipal(identity);
        var ticket = new AuthenticationTicket(principal, Scheme.Name);

        return Task.FromResult(AuthenticateResult.Success(ticket));
    }
    private AuthenticateResult BuildDevTicket()
    {
        var claims = new[]
        {
            new System.Security.Claims.Claim("preferred_username", DevDefaultUpn),
            new System.Security.Claims.Claim("name", DevDefaultName),
            new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Name, DevDefaultUpn),
        };
        var identity = new System.Security.Claims.ClaimsIdentity(claims, Scheme.Name);
        var principal = new System.Security.Claims.ClaimsPrincipal(identity);
        return AuthenticateResult.Success(new AuthenticationTicket(principal, Scheme.Name));
    }
}

internal record ClientPrincipal(
    [property: JsonPropertyName("auth_typ")] string AuthType,
    [property: JsonPropertyName("claims")] List<ClientClaim> Claims,
    [property: JsonPropertyName("name_typ")] string NameType,
    [property: JsonPropertyName("role_typ")] string RoleType);

internal record ClientClaim(
    [property: JsonPropertyName("typ")] string Type,
    [property: JsonPropertyName("val")] string Value);
