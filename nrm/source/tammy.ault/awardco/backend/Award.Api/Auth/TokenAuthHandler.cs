using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Award.Api.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Award.Api.Auth;

public class TokenAuthOptions : AuthenticationSchemeOptions
{
    public string TokenSigningKey { get; set; } = "default-dev-signing-key-change-in-production";
}

public class TokenAuthHandler : AuthenticationHandler<TokenAuthOptions>
{
    public const string SchemeName = "TokenAuth";
    private readonly AwardDbContext _db;

    public TokenAuthHandler(
        IOptionsMonitor<TokenAuthOptions> options,
        ILoggerFactory logger,
        System.Text.Encodings.Web.UrlEncoder encoder,
        AwardDbContext db) : base(options, logger, encoder)
    {
        _db = db;
    }

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        // Token from route: /api/rewards/claim/{token}
        var token = Request.RouteValues["token"]?.ToString();
        if (string.IsNullOrEmpty(token))
            return AuthenticateResult.NoResult();

        var reward = await _db.RewardTransactions
            .Include(r => r.Employee)
            .FirstOrDefaultAsync(r => r.RedemptionToken == token);

        if (reward == null)
            return AuthenticateResult.Fail("Invalid token");

        if (reward.TokenExpiresAt < DateTime.UtcNow)
            return AuthenticateResult.Fail("Token expired");

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, reward.EmployeeId.ToString()),
            new(ClaimTypes.Name, reward.EmployeeName),
            new(ClaimTypes.Role, "Employee"),
            new("RewardTransactionId", reward.Id.ToString()),
            new("RedemptionToken", token)
        };

        var identity = new ClaimsIdentity(claims, SchemeName);
        var ticket = new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName);
        return AuthenticateResult.Success(ticket);
    }
}

public static class TokenService
{
    public static string GenerateToken(int employeeId, int recognitionEventId, string signingKey)
    {
        var payload = $"{employeeId}:{recognitionEventId}:{Guid.NewGuid():N}";
        var signature = ComputeHmac(payload, signingKey);
        var token = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{payload}.{signature}"))
            .Replace('+', '-').Replace('/', '_').TrimEnd('=');
        return token;
    }

    public static bool ValidateTokenFormat(string token, string signingKey)
    {
        try
        {
            var padded = token.Replace('-', '+').Replace('_', '/');
            switch (padded.Length % 4)
            {
                case 2: padded += "=="; break;
                case 3: padded += "="; break;
            }
            var decoded = Encoding.UTF8.GetString(Convert.FromBase64String(padded));
            var parts = decoded.Split('.');
            if (parts.Length != 2) return false;

            var expectedSignature = ComputeHmac(parts[0], signingKey);
            return CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(parts[1]),
                Encoding.UTF8.GetBytes(expectedSignature));
        }
        catch
        {
            return false;
        }
    }

    private static string ComputeHmac(string data, string key)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(key));
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(data));
        return Convert.ToBase64String(hash);
    }
}
