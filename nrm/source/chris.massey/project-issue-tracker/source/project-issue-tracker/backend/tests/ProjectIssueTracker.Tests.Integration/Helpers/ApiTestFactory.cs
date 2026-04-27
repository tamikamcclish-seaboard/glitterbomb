using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using ProjectIssueTracker.Core.Session;
using ProjectIssueTracker.Infrastructure.Persistence;

namespace ProjectIssueTracker.Tests.Integration.Helpers;

/// <summary>
/// WebApplicationFactory for HTTP-level integration tests.
/// Uses an in-memory SQLite database. Auth is provided via the SWA header.
/// </summary>
public class ApiTestFactory : WebApplicationFactory<Program>, IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly string _attachmentTempDir;

    public ApiTestFactory()
    {
        // Keep the SQLite in-memory connection alive for the lifetime of the factory
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        _attachmentTempDir = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString());
        Directory.CreateDirectory(_attachmentTempDir);
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Use "Testing" environment — avoids dev-only seeder while keeping SQLite code path
        builder.UseEnvironment("Testing");

        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                // Local attachment storage in temp dir so upload tests work
                ["LocalAttachment:BasePath"] = _attachmentTempDir,
            });
        });

        builder.ConfigureServices(services =>
        {
            // Remove the existing DbContextOptions so we can replace with the shared connection
            var existingOpts = services
                .Where(d => d.ServiceType == typeof(DbContextOptions<ProjectIssueTrackerDbContext>))
                .ToList();
            foreach (var d in existingOpts) services.Remove(d);

            var existingCtx = services
                .Where(d => d.ServiceType == typeof(ProjectIssueTrackerDbContext))
                .ToList();
            foreach (var d in existingCtx) services.Remove(d);

            // Register replacement that uses the persistent in-memory connection
            services.AddDbContext<ProjectIssueTrackerDbContext>(options =>
                options.UseSqlite(_connection));

            // Create schema via MigrateAsync at service-build time  
            var sp = services.BuildServiceProvider();
            using var scope = sp.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<ProjectIssueTrackerDbContext>();
            db.Database.Migrate();
        });
    }

    /// <summary>
    /// Creates an authenticated HTTP client.
    /// Sets the active role in the session store before creating the client so that
    /// subsequent requests are seen as that role.
    /// </summary>
    public HttpClient CreateAuthenticatedClient(
        string upn = "admin@test.com",
        string role = SessionConstants.Admin)
    {
        // Pre-set the active role in the singleton session store
        using var scope = Services.CreateScope();
        var sessionStore = scope.ServiceProvider.GetRequiredService<ISessionStore>();
        sessionStore.SetActiveRole(upn, role);

        var client = CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
        });
        client.DefaultRequestHeaders.Add("X-MS-CLIENT-PRINCIPAL", BuildSwaHeader(upn));
        return client;
    }

    /// <summary>
    /// Creates a DbContext backed by the same in-memory connection as the app,
    /// for direct data seeding before tests run.
    /// </summary>
    public ProjectIssueTrackerDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<ProjectIssueTrackerDbContext>()
            .UseSqlite(_connection)
            .Options;
        return new ProjectIssueTrackerDbContext(options);
    }

    /// <summary>
    /// Builds the X-MS-CLIENT-PRINCIPAL header value for the given UPN.
    /// </summary>
    public static string BuildSwaHeader(string upn)
    {
        var payload = new
        {
            auth_typ = "aad",
            claims = new[]
            {
                new { typ = "preferred_username", val = upn },
                new { typ = "name", val = "Test User" },
            },
        };
        return Convert.ToBase64String(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(payload)));
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing)
        {
            _connection.Dispose();
            if (Directory.Exists(_attachmentTempDir))
                Directory.Delete(_attachmentTempDir, recursive: true);
        }
    }
}
