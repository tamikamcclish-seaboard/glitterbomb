using System.Security.Claims;
using System.Text.Encodings.Web;
using FluentAssertions;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using NSubstitute;
using StarLog.Api.Auth;
using Xunit;

namespace StarLog.Api.Tests.Auth;

public class DevAuthHandlerTests
{
    private static async Task<AuthenticateResult> InvokeHandler(
        DefaultHttpContext context, IConfiguration configuration)
    {
        var options = Substitute.For<IOptionsMonitor<AuthenticationSchemeOptions>>();
        options.Get("Dev").Returns(new AuthenticationSchemeOptions());

        var handler = new DevAuthHandler(
            options, NullLoggerFactory.Instance, UrlEncoder.Default, configuration);
        await handler.InitializeAsync(
            new AuthenticationScheme("Dev", null, typeof(DevAuthHandler)), context);
        return await handler.AuthenticateAsync();
    }

    [Fact]
    public async Task AlwaysReturnsAuthenticated()
    {
        var context = new DefaultHttpContext();
        var config = new ConfigurationBuilder().Build();

        var result = await InvokeHandler(context, config);

        result.Succeeded.Should().BeTrue();
        result.Principal!.Identity!.IsAuthenticated.Should().BeTrue();
    }

    [Fact]
    public async Task UsesDefaultValues_WhenNoDevAuthConfigured()
    {
        var context = new DefaultHttpContext();
        var config = new ConfigurationBuilder().Build();

        var result = await InvokeHandler(context, config);

        result.Principal!.FindFirst(ClaimTypes.NameIdentifier)!.Value
            .Should().Be("00000000-0000-0000-0000-000000000001");
        result.Principal!.FindFirst(ClaimTypes.Name)!.Value
            .Should().Be("Dev User");
        result.Principal!.FindFirst(ClaimTypes.Email)!.Value
            .Should().Be("dev@localhost");
        result.Principal!.FindFirst(ClaimTypes.Role)!.Value
            .Should().Be("Admin");
    }

    [Fact]
    public async Task UsesConfiguredValues_WhenDevAuthPresent()
    {
        var context = new DefaultHttpContext();
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["DevAuth:UserId"] = "custom-id",
                ["DevAuth:Name"] = "Custom User",
                ["DevAuth:Email"] = "custom@test.com",
                ["DevAuth:Role"] = "Manager",
            })
            .Build();

        var result = await InvokeHandler(context, config);

        result.Principal!.FindFirst(ClaimTypes.NameIdentifier)!.Value
            .Should().Be("custom-id");
        result.Principal!.FindFirst(ClaimTypes.Name)!.Value
            .Should().Be("Custom User");
        result.Principal!.FindFirst(ClaimTypes.Email)!.Value
            .Should().Be("custom@test.com");
        result.Principal!.FindFirst(ClaimTypes.Role)!.Value
            .Should().Be("Manager");
    }
}
