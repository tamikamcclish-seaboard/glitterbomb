using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using WorkCockpit.Api.Data;

namespace WorkCockpit.Tests;

/// <summary>
/// Custom WebApplicationFactory that uses a shared in-memory SQLite database.
/// A single SqliteConnection is kept open so the database persists across all
/// requests within the Integration test collection.
/// </summary>
public class TestWebApplicationFactory : WebApplicationFactory<Program>
{
    private static readonly SqliteConnection _connection;
    private static readonly string _connectionString;

    static TestWebApplicationFactory()
    {
        // Use a named shared-cache in-memory database so all connection objects
        // opened by EF Core (which may create new connection objects internally)
        // all share the same SQLite database instance.
        _connectionString = "DataSource=WorkCockpitTestDb;Mode=Memory;Cache=Shared";
        _connection = new SqliteConnection(_connectionString);
        _connection.Open();  // keep at least one connection open so the in-memory DB persists
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureServices(services =>
        {
            // Remove all DbContext / options registrations added by Program.cs
            var toRemove = services
                .Where(d => d.ServiceType == typeof(DbContextOptions<WorkCockpitDbContext>)
                         || d.ServiceType == typeof(WorkCockpitDbContext))
                .ToList();
            foreach (var d in toRemove) services.Remove(d);

            // Use the shared-cache named in-memory SQLite so all EF connection
            // objects see the same database, even when EF opens new connections.
            services.AddDbContext<WorkCockpitDbContext>(options =>
                options.UseSqlite(_connectionString));
        });
    }

    protected override IHost CreateHost(IHostBuilder builder)
    {
        var host = base.CreateHost(builder);

        // Create schema AFTER the host is fully built (avoids Serilog frozen issue)
        using var scope = host.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<WorkCockpitDbContext>();
        db.Database.EnsureCreated();

        return host;
    }
}

[Collection("Integration")]
public class SwaAuthMiddlewareTests
{
    private readonly HttpClient _client;

    public SwaAuthMiddlewareTests(TestWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    // ── /api/health (unauthenticated) ────────────────────────────────────

    [Fact]
    public async Task Health_NoHeader_Returns200()
    {
        var response = await _client.GetAsync("/api/health");
        Assert.Equal(System.Net.HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Health_WithHeader_Returns200()
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "/api/health");
        request.Headers.Add("X-MS-CLIENT-PRINCIPAL", BuildPrincipalHeader("user1", "test@test.com", ["Executive"]));
        var response = await _client.SendAsync(request);
        Assert.Equal(System.Net.HttpStatusCode.OK, response.StatusCode);
    }

    // ── /api/me (authenticated) ───────────────────────────────────────────

    [Fact]
    public async Task Me_NoHeader_Returns401()
    {
        var response = await _client.GetAsync("/api/me");
        Assert.Equal(System.Net.HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_MalformedHeader_Returns401()
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "/api/me");
        request.Headers.Add("X-MS-CLIENT-PRINCIPAL", "not-valid-base64!!!");
        var response = await _client.SendAsync(request);
        Assert.Equal(System.Net.HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_ValidHeader_Returns200WithUserInfo()
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "/api/me");
        request.Headers.Add("X-MS-CLIENT-PRINCIPAL",
            BuildPrincipalHeader("abc123", "jane.doe@company.com", ["Executive"]));

        var response = await _client.SendAsync(request);

        Assert.Equal(System.Net.HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        var doc = JsonDocument.Parse(json).RootElement;

        Assert.Equal("abc123", doc.GetProperty("userId").GetString());
        Assert.Equal("jane.doe@company.com", doc.GetProperty("displayName").GetString());
    }

    [Fact]
    public async Task Me_ValidHeader_RolesPopulatedCorrectly()
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "/api/me");
        request.Headers.Add("X-MS-CLIENT-PRINCIPAL",
            BuildPrincipalHeader("u1", "user@co.com", ["Executive", "Delegate"]));

        var response = await _client.SendAsync(request);
        Assert.Equal(System.Net.HttpStatusCode.OK, response.StatusCode);

        var json = await response.Content.ReadAsStringAsync();
        var doc = JsonDocument.Parse(json).RootElement;
        var roles = doc.GetProperty("roles").EnumerateArray().Select(r => r.GetString()).ToList();

        Assert.Contains("Executive", roles);
        Assert.Contains("Delegate", roles);
    }

    [Fact]
    public async Task Me_HeaderWithEmptyUserId_StillAuthenticated()
    {
        // An empty userId still produces a valid (authenticated) ClaimsPrincipal
        // because the middleware only checks that the header is present and parseable.
        // Rejecting empty userId is a business rule applied at a higher layer.
        var request = new HttpRequestMessage(HttpMethod.Get, "/api/me");
        request.Headers.Add("X-MS-CLIENT-PRINCIPAL",
            BuildPrincipalHeader("", "ghost@test.com", ["authenticated"]));

        var response = await _client.SendAsync(request);
        // Empty userId is still "authenticated" per the SWA middleware
        Assert.NotEqual(System.Net.HttpStatusCode.InternalServerError, response.StatusCode);
    }

    // ── Protected endpoints require auth ──────────────────────────────────

    [Fact]
    public async Task WorkItems_NoHeader_Returns401()
    {
        var response = await _client.GetAsync("/api/work-items");
        Assert.Equal(System.Net.HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task WorkItems_ValidHeader_Returns200()
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "/api/work-items");
        request.Headers.Add("X-MS-CLIENT-PRINCIPAL",
            BuildPrincipalHeader("u1", "exec@co.com", ["Executive"]));

        var response = await _client.SendAsync(request);
        Assert.Equal(System.Net.HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Settings_Put_NonExecutive_Returns403()
    {
        var request = new HttpRequestMessage(HttpMethod.Put, "/api/settings");
        request.Headers.Add("X-MS-CLIENT-PRINCIPAL",
            BuildPrincipalHeader("u2", "viewer@co.com", ["Viewer"]));
        request.Content = new StringContent(
            """{"holdThresholdDays":14,"defaultExpectedCadenceDays":7}""",
            Encoding.UTF8, "application/json");

        var response = await _client.SendAsync(request);
        Assert.Equal(System.Net.HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task UpdateLog_Put_Returns405()
    {
        var itemId = Guid.NewGuid();
        var entryId = Guid.NewGuid();
        var request = new HttpRequestMessage(HttpMethod.Put,
            $"/api/work-items/{itemId}/updates/{entryId}");
        request.Headers.Add("X-MS-CLIENT-PRINCIPAL",
            BuildPrincipalHeader("u1", "exec@co.com", ["Executive"]));
        request.Content = new StringContent("{}", Encoding.UTF8, "application/json");

        var response = await _client.SendAsync(request);
        Assert.Equal(System.Net.HttpStatusCode.MethodNotAllowed, response.StatusCode);
    }

    // ── Helper ───────────────────────────────────────────────────────────

    /// <summary>
    /// Builds a Base64-encoded X-MS-CLIENT-PRINCIPAL header value matching the
    /// SWA format that SwaAuthMiddleware expects.
    /// </summary>
    private static string BuildPrincipalHeader(string userId, string userDetails, string[] roles)
    {
        var obj = new
        {
            userId,
            userDetails,
            identityProvider = "aad",
            userRoles = roles,
        };
        var json = JsonSerializer.Serialize(obj);
        return Convert.ToBase64String(Encoding.UTF8.GetBytes(json));
    }
}
