using System.Net;
using GuymonVisitorApi.Data;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace GuymonVisitorApi.Tests;

/// <summary>
/// Verifies: PLAN.md — Rate limiting configured as fixed window 10 req/min on kiosk endpoints.
/// 
/// NOTE: Full rate-limit integration test (429 on 11th request to POST /api/visitors)
/// is deferred to Task 13 when the endpoint exists. This file verifies middleware
/// configuration and will be expanded later.
/// </summary>
public class RateLimitTests : IDisposable
{
    private readonly WebApplicationFactory<Program> _factory;

    public RateLimitTests()
    {
        _factory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder =>
            {
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll(typeof(DbContextOptions<AppDbContext>));
                    services.RemoveAll(typeof(AppDbContext));
                    services.AddDbContext<AppDbContext>(options =>
                        options.UseInMemoryDatabase("RateLimitTests")
                               .UseInternalServiceProvider(
                                   new ServiceCollection()
                                       .AddEntityFrameworkInMemoryDatabase()
                                       .BuildServiceProvider()));
                });
            });
    }

    public void Dispose()
    {
        _factory.Dispose();
    }

    [Fact]
    public async Task RateLimiter_DoesNotBlock_HealthEndpoint()
    {
        // Arrange — health endpoint is anonymous and not rate-limited
        using var client = _factory.CreateClient();

        // Act — send 15 requests (more than the 10 req/min limit)
        var responses = new List<HttpResponseMessage>();
        for (int i = 0; i < 15; i++)
        {
            responses.Add(await client.GetAsync("/api/health"));
        }

        // Assert — all should succeed (health is not behind the "kiosk" rate limiter)
        Assert.All(responses, r => Assert.Equal(HttpStatusCode.OK, r.StatusCode));
    }

    // TODO: Task 13 — Add these tests when POST /api/visitors endpoint is implemented:
    //
    // [Fact]
    // public async Task KioskPost_ExceedsRateLimit_Returns429()
    // {
    //     // Send 11+ rapid POST requests to /api/visitors
    //     // Verify 429 TooManyRequests on the 11th request
    // }
    //
    // [Fact]
    // public async Task KioskPost_WithinRateLimit_Returns201()
    // {
    //     // Send <= 10 POST requests within 1 minute window
    //     // Verify all succeed with 201
    // }
}
