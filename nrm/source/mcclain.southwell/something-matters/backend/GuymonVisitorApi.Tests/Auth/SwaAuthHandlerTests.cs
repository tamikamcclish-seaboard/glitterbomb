using System.Security.Claims;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using GuymonVisitorApi;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using NSubstitute;

namespace GuymonVisitorApi.Tests.Auth;

/// <summary>Verifies: PLAN.md — SwaAuthHandler decodes X-MS-CLIENT-PRINCIPAL header from Azure SWA</summary>
public class SwaAuthHandlerTests
{
    private static async Task<AuthenticateResult> AuthenticateWithHeader(string? headerValue)
    {
        // Arrange
        var options = Substitute.For<IOptionsMonitor<AuthenticationSchemeOptions>>();
        options.Get(Arg.Any<string>()).Returns(new AuthenticationSchemeOptions());

        var loggerFactory = Substitute.For<ILoggerFactory>();
        loggerFactory.CreateLogger(Arg.Any<string>()).Returns(Substitute.For<ILogger>());

        var handler = new SwaAuthHandler(options, loggerFactory, UrlEncoder.Default);

        var scheme = new AuthenticationScheme("SwaAuth", null, typeof(SwaAuthHandler));
        var context = new DefaultHttpContext();

        if (headerValue is not null)
            context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = headerValue;

        await handler.InitializeAsync(scheme, context);

        // Act
        return await handler.AuthenticateAsync();
    }

    private static string BuildBase64Principal(
        string userId = "user-123",
        string userDetails = "visitor@example.com",
        string[]? roles = null,
        ClientPrincipalClaim[]? claims = null)
    {
        var principal = new
        {
            identityProvider = "aad",
            userId,
            userDetails,
            userRoles = roles ?? new[] { "authenticated", "anonymous" },
            claims = claims ?? Array.Empty<ClientPrincipalClaim>()
        };
        var json = JsonSerializer.Serialize(principal);
        return Convert.ToBase64String(Encoding.UTF8.GetBytes(json));
    }

    // DTO to match the serialization shape
    private sealed class ClientPrincipalClaim
    {
        public string typ { get; set; } = "";
        public string val { get; set; } = "";
    }

    // ── Valid header tests ──

    [Fact]
    public async Task ValidHeader_ReturnsSuccess()
    {
        var header = BuildBase64Principal();

        var result = await AuthenticateWithHeader(header);

        Assert.True(result.Succeeded);
        Assert.NotNull(result.Ticket);
    }

    [Fact]
    public async Task ValidHeader_ExtractsUserId()
    {
        var header = BuildBase64Principal(userId: "abc-def-123");

        var result = await AuthenticateWithHeader(header);

        var userId = result.Principal!.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        Assert.Equal("abc-def-123", userId);
    }

    [Fact]
    public async Task ValidHeader_ExtractsEmail()
    {
        var header = BuildBase64Principal(userDetails: "jane@seaboard.com");

        var result = await AuthenticateWithHeader(header);

        var email = result.Principal!.FindFirst(ClaimTypes.Email)?.Value;
        Assert.Equal("jane@seaboard.com", email);
    }

    [Fact]
    public async Task ValidHeader_ExtractsPreferredUsername()
    {
        var header = BuildBase64Principal(userDetails: "jane@seaboard.com");

        var result = await AuthenticateWithHeader(header);

        var preferred = result.Principal!.FindFirst("preferred_username")?.Value;
        Assert.Equal("jane@seaboard.com", preferred);
    }

    [Fact]
    public async Task ValidHeader_MapsRoles_ExcludesAnonymous()
    {
        var header = BuildBase64Principal(roles: new[] { "authenticated", "anonymous", "Admin" });

        var result = await AuthenticateWithHeader(header);

        Assert.True(result.Principal!.IsInRole("Admin"));
        Assert.True(result.Principal!.IsInRole("authenticated"));
        Assert.False(result.Principal!.IsInRole("anonymous"));
    }

    [Fact]
    public async Task ValidHeader_MapsClaims()
    {
        var header = BuildBase64Principal(claims: new[]
        {
            new ClientPrincipalClaim { typ = "department", val = "Operations" }
        });

        var result = await AuthenticateWithHeader(header);

        var dept = result.Principal!.FindFirst("department")?.Value;
        Assert.Equal("Operations", dept);
    }

    [Fact]
    public async Task ValidHeader_UsesSwaAuthScheme()
    {
        var header = BuildBase64Principal();

        var result = await AuthenticateWithHeader(header);

        Assert.Equal("SwaAuth", result.Ticket!.AuthenticationScheme);
    }

    // ── Missing header tests ──

    [Fact]
    public async Task MissingHeader_ReturnsNoResult()
    {
        var result = await AuthenticateWithHeader(null);

        Assert.False(result.Succeeded);
        Assert.True(result.None);
    }

    [Fact]
    public async Task EmptyHeader_ReturnsNoResult()
    {
        var result = await AuthenticateWithHeader("");

        Assert.False(result.Succeeded);
        Assert.True(result.None);
    }

    // ── Invalid header tests ──

    [Fact]
    public async Task InvalidBase64_ReturnsFail()
    {
        var result = await AuthenticateWithHeader("!!!not-base64!!!");

        Assert.False(result.Succeeded);
        Assert.False(result.None);
        Assert.NotNull(result.Failure);
    }

    [Fact]
    public async Task ValidBase64_InvalidJson_ReturnsFail()
    {
        var header = Convert.ToBase64String(Encoding.UTF8.GetBytes("not json"));

        var result = await AuthenticateWithHeader(header);

        Assert.False(result.Succeeded);
    }

    [Fact]
    public async Task ValidBase64_EmptyUserId_ReturnsFail()
    {
        var header = BuildBase64Principal(userId: "");

        var result = await AuthenticateWithHeader(header);

        Assert.False(result.Succeeded);
        Assert.NotNull(result.Failure);
    }
}
