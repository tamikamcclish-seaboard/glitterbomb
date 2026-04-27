using System.Net;
using GuymonVisitorApi.Data;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace GuymonVisitorApi.Tests;

/// <summary>Verifies: PLAN.md — GET /api/health returns 200 (anonymous allowed)</summary>
public class HealthEndpointTests : IDisposable
{
    private readonly WebApplicationFactory<Program> _factory;
    private readonly HttpClient _client;

    public HealthEndpointTests()
    {
        _factory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll(typeof(DbContextOptions<AppDbContext>));
                    services.RemoveAll(typeof(AppDbContext));
                    services.AddDbContext<AppDbContext>(options =>
                        options.UseInMemoryDatabase("HealthTests")
                               .UseInternalServiceProvider(
                                   new ServiceCollection()
                                       .AddEntityFrameworkInMemoryDatabase()
                                       .BuildServiceProvider()));
                });
            });
        _client = _factory.CreateClient();
    }

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    [Fact]
    public async Task HealthEndpoint_Returns200()
    {
        // Act
        var response = await _client.GetAsync("/api/health");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task HealthEndpoint_ReturnsHealthy()
    {
        // Act
        var response = await _client.GetAsync("/api/health");
        var content = await response.Content.ReadAsStringAsync();

        // Assert
        Assert.StartsWith("Healthy", content);
    }

    [Fact]
    public async Task HealthEndpoint_DoesNotRequireAuth()
    {
        // Arrange — production mode, no auth headers
        using var prodFactory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder =>
            {
                builder.UseSetting("ASPNETCORE_ENVIRONMENT", "Production");
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll(typeof(DbContextOptions<AppDbContext>));
                    services.RemoveAll(typeof(AppDbContext));
                    services.AddDbContext<AppDbContext>(options =>
                        options.UseInMemoryDatabase("HealthTestsProd")
                               .UseInternalServiceProvider(
                                   new ServiceCollection()
                                       .AddEntityFrameworkInMemoryDatabase()
                                       .BuildServiceProvider()));
                });
            });
        using var prodClient = prodFactory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false
        });

        // Act
        var response = await prodClient.GetAsync("/api/health");

        // Assert — should not return 401/403
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
