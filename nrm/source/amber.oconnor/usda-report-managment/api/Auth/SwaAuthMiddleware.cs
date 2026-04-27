using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace UsdaReportManagement.Api.Auth;

public class SwaAuthMiddleware(RequestDelegate next)
{
    private sealed record ClientPrincipalClaim(
        [property: JsonPropertyName("typ")] string Typ,
        [property: JsonPropertyName("val")] string Val);

    private sealed record ClientPrincipal(
        [property: JsonPropertyName("identityProvider")] string IdentityProvider,
        [property: JsonPropertyName("userId")] string UserId,
        [property: JsonPropertyName("userDetails")] string UserDetails,
        [property: JsonPropertyName("userRoles")] IEnumerable<string> UserRoles,
        [property: JsonPropertyName("claims")] IEnumerable<ClientPrincipalClaim>? Claims);

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public async Task InvokeAsync(HttpContext context)
    {
        if (context.Request.Headers.TryGetValue("X-MS-CLIENT-PRINCIPAL", out var headerValue)
            && !string.IsNullOrWhiteSpace(headerValue))
        {
            try
            {
                var decoded = Convert.FromBase64String(headerValue.ToString());
                var json = Encoding.UTF8.GetString(decoded);
                var principal = JsonSerializer.Deserialize<ClientPrincipal>(json, JsonOptions);

                if (principal is not null)
                {
                    var claims = new List<Claim>
                    {
                        new(ClaimTypes.NameIdentifier, principal.UserId),
                        new("userDetails", principal.UserDetails)
                    };

                    foreach (var role in principal.UserRoles)
                        claims.Add(new Claim(ClaimTypes.Role, role));

                    if (principal.Claims is not null)
                    {
                        foreach (var claim in principal.Claims)
                            claims.Add(new Claim(claim.Typ, claim.Val));
                    }

                    var identity = new ClaimsIdentity(claims, "SWA");
                    context.User = new ClaimsPrincipal(identity);
                }
            }
            catch (Exception ex)
            {
                var logger = context.RequestServices.GetRequiredService<ILogger<SwaAuthMiddleware>>();
                logger.LogWarning(ex, "Failed to parse X-MS-CLIENT-PRINCIPAL header — treating as anonymous");
            }
        }

        await next(context);
    }
}
