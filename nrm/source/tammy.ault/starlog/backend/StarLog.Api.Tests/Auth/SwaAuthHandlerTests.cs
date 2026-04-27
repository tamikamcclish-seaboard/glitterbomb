using System.Security.Claims;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using NSubstitute;
using StarLog.Api.Auth;
using Xunit;

namespace StarLog.Api.Tests.Auth;

public class SwaAuthHandlerTests
{
    private static async Task<AuthenticateResult> InvokeHandler(DefaultHttpContext context)
    {
        var options = Substitute.For<IOptionsMonitor<AuthenticationSchemeOptions>>();
        options.Get("SwaAuth").Returns(new AuthenticationSchemeOptions());

        var handler = new SwaAuthHandler(options, NullLoggerFactory.Instance, UrlEncoder.Default);
        await handler.InitializeAsync(
            new AuthenticationScheme("SwaAuth", null, typeof(SwaAuthHandler)), context);
        return await handler.AuthenticateAsync();
    }

    private static string CreatePrincipalHeader(
        string userId = "user-123",
        string userDetails = "john@test.com",
        string[]? userRoles = null,
        object[]? claims = null)
    {
        var principal = new
        {
            identityProvider = "aad",
            userId,
            userDetails,
            userRoles = userRoles ?? new[] { "Admin" },
            claims = claims ?? new object[]
            {
                new { typ = "name", val = "John Doe" },
                new { typ = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress", val = "john@test.com" },
            },
        };
        var json = JsonSerializer.Serialize(principal);
        return Convert.ToBase64String(Encoding.UTF8.GetBytes(json));
    }

    [Fact]
    public async Task ValidHeader_ReturnsAuthenticatedIdentity()
    {
        var context = new DefaultHttpContext();
        context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = CreatePrincipalHeader();

        var result = await InvokeHandler(context);

        result.Succeeded.Should().BeTrue();
        result.Principal.Should().NotBeNull();
        result.Principal!.Identity!.IsAuthenticated.Should().BeTrue();
    }

    [Fact]
    public async Task MissingHeader_ReturnsNoResult()
    {
        var context = new DefaultHttpContext();

        var result = await InvokeHandler(context);

        result.Succeeded.Should().BeFalse();
        result.None.Should().BeTrue();
    }

    [Fact]
    public async Task InvalidBase64_ReturnsFail()
    {
        var context = new DefaultHttpContext();
        context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = "not-valid-base64!!!";

        var result = await InvokeHandler(context);

        result.Succeeded.Should().BeFalse();
        result.Failure.Should().NotBeNull();
    }

    [Fact]
    public async Task Roles_ExtractedCorrectly_AnonymousFiltered()
    {
        var context = new DefaultHttpContext();
        context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = CreatePrincipalHeader(
            userRoles: new[] { "Admin", "Manager", "anonymous" });

        var result = await InvokeHandler(context);

        result.Succeeded.Should().BeTrue();
        var roles = result.Principal!.FindAll(ClaimTypes.Role).Select(c => c.Value).ToList();
        roles.Should().Contain("Admin");
        roles.Should().Contain("Manager");
        roles.Should().NotContain("anonymous");
    }

    [Fact]
    public async Task UserDetails_MappedToEmailAndPreferredUsername()
    {
        var context = new DefaultHttpContext();
        context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = CreatePrincipalHeader(
            userDetails: "jane@example.com",
            claims: Array.Empty<object>());

        var result = await InvokeHandler(context);

        result.Succeeded.Should().BeTrue();

        var emailClaim = result.Principal!.FindFirst(ClaimTypes.Email);
        emailClaim.Should().NotBeNull();
        emailClaim!.Value.Should().Be("jane@example.com");

        var preferredUsername = result.Principal!.FindFirst("preferred_username");
        preferredUsername.Should().NotBeNull();
        preferredUsername!.Value.Should().Be("jane@example.com");
    }

    [Fact]
    public async Task HealthEndpoint_ReturnsNoResult()
    {
        var context = new DefaultHttpContext();
        context.Request.Path = "/api/health";
        context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = CreatePrincipalHeader();

        var result = await InvokeHandler(context);

        result.None.Should().BeTrue();
    }

    [Fact]
    public async Task AuthEndpoint_ReturnsNoResult()
    {
        var context = new DefaultHttpContext();
        context.Request.Path = "/.auth/me";
        context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = CreatePrincipalHeader();

        var result = await InvokeHandler(context);

        result.None.Should().BeTrue();
    }
}
