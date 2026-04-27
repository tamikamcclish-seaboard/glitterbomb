using System.Security.Claims;
using System.Text.Encodings.Web;
using GuymonVisitorApi;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using NSubstitute;

namespace GuymonVisitorApi.Tests.Auth;

/// <summary>Verifies: PLAN.md — DevAuthHandler auto-authenticates with admin role in dev mode</summary>
public class DevAuthHandlerTests
{
    private async Task<AuthenticateResult> AuthenticateAsync()
    {
        // Arrange
        var options = Substitute.For<IOptionsMonitor<AuthenticationSchemeOptions>>();
        options.Get(Arg.Any<string>()).Returns(new AuthenticationSchemeOptions());

        var loggerFactory = Substitute.For<ILoggerFactory>();
        loggerFactory.CreateLogger(Arg.Any<string>()).Returns(Substitute.For<ILogger>());

        var handler = new DevAuthHandler(options, loggerFactory, UrlEncoder.Default);

        var scheme = new AuthenticationScheme("Dev", null, typeof(DevAuthHandler));
        var context = new DefaultHttpContext();

        await handler.InitializeAsync(scheme, context);

        // Act
        return await handler.AuthenticateAsync();
    }

    [Fact]
    public async Task AlwaysAuthenticates_ReturnsSuccess()
    {
        var result = await AuthenticateAsync();

        Assert.True(result.Succeeded);
        Assert.NotNull(result.Ticket);
    }

    [Fact]
    public async Task AlwaysAuthenticates_HasDevUserName()
    {
        var result = await AuthenticateAsync();

        var name = result.Principal!.FindFirst(ClaimTypes.Name)?.Value;
        Assert.Equal("Dev User", name);
    }

    [Fact]
    public async Task AlwaysAuthenticates_HasAdminRole()
    {
        var result = await AuthenticateAsync();

        Assert.True(result.Principal!.IsInRole("Admin"));
    }

    [Fact]
    public async Task AlwaysAuthenticates_HasDevUserId()
    {
        var result = await AuthenticateAsync();

        var userId = result.Principal!.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        Assert.Equal("dev-user-1", userId);
    }

    [Fact]
    public async Task AlwaysAuthenticates_HasEmailClaim()
    {
        var result = await AuthenticateAsync();

        var email = result.Principal!.FindFirst(ClaimTypes.Email)?.Value;
        Assert.Equal("dev@localhost", email);
    }

    [Fact]
    public async Task AlwaysAuthenticates_UsesDevScheme()
    {
        var result = await AuthenticateAsync();

        Assert.Equal("Dev", result.Ticket!.AuthenticationScheme);
    }
}
