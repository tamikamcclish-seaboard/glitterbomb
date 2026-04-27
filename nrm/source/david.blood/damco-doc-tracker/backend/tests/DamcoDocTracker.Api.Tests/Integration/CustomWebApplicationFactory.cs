using DamcoDocTracker.Api.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DamcoDocTracker.Api.Tests.Integration;

public class CustomWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _dbName = $"TestDb_{Guid.NewGuid()}";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureTestServices(services =>
        {
            // Remove MySQL DbContext registration
            var descriptor = services.SingleOrDefault(
                d => d.ServiceType == typeof(DbContextOptions<AppDbContext>));
            if (descriptor != null) services.Remove(descriptor);

            // Add InMemory DbContext
            services.AddDbContext<AppDbContext>(options =>
            {
                options.UseInMemoryDatabase(_dbName);
            });

            // Register test auth handler and set as default
            services.AddAuthentication()
                .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(
                    TestAuthHandler.SchemeName, null);

            services.PostConfigure<AuthenticationOptions>(opts =>
            {
                opts.DefaultAuthenticateScheme = TestAuthHandler.SchemeName;
                opts.DefaultChallengeScheme = TestAuthHandler.SchemeName;
            });
        });
    }

    /// <summary>
    /// Ensures the InMemory database is created (including HasData seeds) and returns a fresh scope's DbContext.
    /// </summary>
    public AppDbContext CreateDbContext()
    {
        var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.Database.EnsureCreated();
        return db;
    }

    /// <summary>
    /// Deletes and recreates the InMemory database for test isolation.
    /// </summary>
    public void ResetDatabase()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.Database.EnsureDeleted();
        db.Database.EnsureCreated();
    }

    /// <summary>
    /// Creates an HttpClient authenticated as the given user.
    /// </summary>
    public HttpClient CreateAuthenticatedClient(string email, string? name = null)
    {
        var client = CreateClient();
        client.DefaultRequestHeaders.Add(TestAuthHandler.EmailHeader, email);
        client.DefaultRequestHeaders.Add(TestAuthHandler.NameHeader, name ?? email);
        return client;
    }

    /// <summary>
    /// Creates an HttpClient with no authentication headers (anonymous).
    /// </summary>
    public HttpClient CreateAnonymousClient()
    {
        return CreateClient();
    }

    /// <summary>
    /// Creates an HttpClient authenticated as the document manager.
    /// </summary>
    public HttpClient CreateManagerClient()
    {
        return CreateAuthenticatedClient("manager@seaboardfoods.com", "Manager User");
    }

    /// <summary>
    /// Creates an HttpClient authenticated as a team viewer (read + comment only).
    /// </summary>
    public HttpClient CreateViewerClient()
    {
        return CreateAuthenticatedClient("viewer@seaboardfoods.com", "Viewer User");
    }
}
