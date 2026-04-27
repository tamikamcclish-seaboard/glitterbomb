using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Award.Api.Auth;
using FluentAssertions;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Award.Api.Tests.Auth;

public class SwaAuthHandlerTests
{
    private static SwaAuthHandler CreateHandler(HttpContext context)
    {
        var options = new SwaAuthOptions();
        var optionsMonitor = new TestOptionsMonitor<SwaAuthOptions>(options);
        var handler = new SwaAuthHandler(
            optionsMonitor,
            NullLoggerFactory.Instance,
            System.Text.Encodings.Web.UrlEncoder.Default);

        handler.InitializeAsync(new AuthenticationScheme(SwaAuthHandler.SchemeName, null, typeof(SwaAuthHandler)), context).Wait();
        return handler;
    }

    private static string EncodeClientPrincipal(object principal)
    {
        var json = JsonSerializer.Serialize(principal);
        return Convert.ToBase64String(Encoding.UTF8.GetBytes(json));
    }

    [Fact]
    public async Task MissingHeader_ReturnsNoResult()
    {
        var context = new DefaultHttpContext();
        var handler = CreateHandler(context);

        var result = await handler.AuthenticateAsync();

        result.None.Should().BeTrue();
    }

    [Fact]
    public async Task ValidPrincipal_ReturnsSuccess()
    {
        var context = new DefaultHttpContext();
        var principal = new
        {
            identityProvider = "aad",
            userId = "user-123",
            userDetails = "test@seaboardfoods.com",
            userRoles = new[] { "authenticated", "HRAdmin" },
            claims = new[]
            {
                new { typ = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress", val = "test@seaboardfoods.com" }
            }
        };
        context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = EncodeClientPrincipal(principal);

        var handler = CreateHandler(context);
        var result = await handler.AuthenticateAsync();

        result.Succeeded.Should().BeTrue();
        result.Principal!.FindFirst(ClaimTypes.NameIdentifier)!.Value.Should().Be("user-123");
        result.Principal!.FindFirst(ClaimTypes.Role)!.Value.Should().Be("HRAdmin");
        result.Principal!.IsInRole("HRAdmin").Should().BeTrue();
    }

    [Fact]
    public async Task ValidPrincipal_FiltersAnonymousRole()
    {
        var context = new DefaultHttpContext();
        var principal = new
        {
            identityProvider = "aad",
            userId = "user-456",
            userDetails = "manager@seaboardfoods.com",
            userRoles = new[] { "anonymous", "authenticated", "Manager" }
        };
        context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = EncodeClientPrincipal(principal);

        var handler = CreateHandler(context);
        var result = await handler.AuthenticateAsync();

        result.Succeeded.Should().BeTrue();
        var roles = result.Principal!.FindAll(ClaimTypes.Role).Select(c => c.Value).ToList();
        roles.Should().Contain("Manager");
        roles.Should().NotContain("anonymous");
        roles.Should().NotContain("authenticated");
    }

    [Fact]
    public async Task InvalidBase64_ReturnsFail()
    {
        var context = new DefaultHttpContext();
        context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = "not-valid-base64!!!";

        var handler = CreateHandler(context);
        var result = await handler.AuthenticateAsync();

        result.Succeeded.Should().BeFalse();
    }

    [Fact]
    public async Task EmptyUserId_ReturnsFail()
    {
        var context = new DefaultHttpContext();
        var principal = new { identityProvider = "aad", userId = "", userDetails = "test" };
        context.Request.Headers["X-MS-CLIENT-PRINCIPAL"] = EncodeClientPrincipal(principal);

        var handler = CreateHandler(context);
        var result = await handler.AuthenticateAsync();

        result.Succeeded.Should().BeFalse();
    }
}

// Helper for tests
public class TestOptionsMonitor<T> : IOptionsMonitor<T> where T : class, new()
{
    public TestOptionsMonitor(T currentValue) => CurrentValue = currentValue;
    public T CurrentValue { get; }
    public T Get(string? name) => CurrentValue;
    public IDisposable? OnChange(Action<T, string?> listener) => null;
}
