using System.Security.Claims;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using NSubstitute;
using ProjectIssueTracker.Api.Authentication;

namespace ProjectIssueTracker.Tests.Unit.Authentication;

public class SwaAuthHandlerTests
{
    private static async Task<SwaAuthHandler> CreateHandler(string? headerValue = null)
    {
        var options = Substitute.For<IOptionsMonitor<AuthenticationSchemeOptions>>();
        options.Get(Arg.Any<string>()).Returns(new AuthenticationSchemeOptions());

        var loggerFactory = Substitute.For<ILoggerFactory>();
        loggerFactory.CreateLogger(Arg.Any<string>()).Returns(Substitute.For<ILogger>());

        var handler = new SwaAuthHandler(options, loggerFactory, UrlEncoder.Default);

        var context = new DefaultHttpContext();
        if (headerValue != null)
            context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = headerValue;

        var scheme = new AuthenticationScheme(SwaAuthHandler.SchemeName, null, typeof(SwaAuthHandler));
        await handler.InitializeAsync(scheme, context);

        return handler;
    }

    private static string BuildValidPayloadBase64(string upn)
    {
        var payload = new
        {
            auth_typ = "aad",
            claims = new[]
            {
                new { typ = "preferred_username", val = upn },
                new { typ = "name", val = "Test User" }
            },
            name_typ = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress",
            role_typ = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"
        };
        var json = JsonSerializer.Serialize(payload);
        return Convert.ToBase64String(Encoding.UTF8.GetBytes(json));
    }

    [Fact]
    public async Task HandleAuthenticate_MissingHeader_ReturnsNoResult()
    {
        var handler = await CreateHandler();

        var result = await handler.AuthenticateAsync();

        result.None.Should().BeTrue();
    }

    [Fact]
    public async Task HandleAuthenticate_MalformedBase64_ReturnsFail()
    {
        var handler = await CreateHandler("!!!not-valid-base64!!!");

        var result = await handler.AuthenticateAsync();

        result.Failure.Should().NotBeNull();
        result.Failure!.Message.Should().Contain("Malformed");
    }

    [Fact]
    public async Task HandleAuthenticate_ValidBase64InvalidJson_ReturnsFail()
    {
        var invalidJson = "{ this is not json }}}";
        var base64 = Convert.ToBase64String(Encoding.UTF8.GetBytes(invalidJson));
        var handler = await CreateHandler(base64);

        var result = await handler.AuthenticateAsync();

        result.Failure.Should().NotBeNull();
        result.Failure!.Message.Should().Contain("Failed to parse");
    }

    [Fact]
    public async Task HandleAuthenticate_ValidPayload_MissingUpn_ReturnsFail()
    {
        var payload = new
        {
            auth_typ = "aad",
            claims = new[] { new { typ = "name", val = "Test User" } },
            name_typ = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name",
            role_typ = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"
        };
        var json = JsonSerializer.Serialize(payload);
        var base64 = Convert.ToBase64String(Encoding.UTF8.GetBytes(json));
        var handler = await CreateHandler(base64);

        var result = await handler.AuthenticateAsync();

        result.Failure.Should().NotBeNull();
        result.Failure!.Message.Should().Contain("UPN");
    }

    [Fact]
    public async Task HandleAuthenticate_ValidPayload_WithUpn_ReturnsSuccess_WithClaimsPrincipal()
    {
        var handler = await CreateHandler(BuildValidPayloadBase64("user@company.com"));

        var result = await handler.AuthenticateAsync();

        result.Succeeded.Should().BeTrue();
        result.Principal.Should().NotBeNull();
    }

    [Fact]
    public async Task HandleAuthenticate_ValidPayload_WithUpn_ClaimsPrincipalContainsNameClaim()
    {
        var handler = await CreateHandler(BuildValidPayloadBase64("user@company.com"));

        var result = await handler.AuthenticateAsync();

        result.Succeeded.Should().BeTrue();
        var nameClaim = result.Principal!.FindFirst(ClaimTypes.Name);
        nameClaim.Should().NotBeNull();
        nameClaim!.Value.Should().Be("user@company.com");
    }
}
