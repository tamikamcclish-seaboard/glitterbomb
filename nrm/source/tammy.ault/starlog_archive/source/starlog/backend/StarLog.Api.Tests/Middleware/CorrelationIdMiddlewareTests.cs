using FluentAssertions;
using Microsoft.AspNetCore.Http;
using StarLog.Api.Middleware;
using Xunit;

namespace StarLog.Api.Tests.Middleware;

public class CorrelationIdMiddlewareTests
{
    [Fact]
    public async Task InvokeAsync_GeneratesCorrelationId_WhenHeaderMissing()
    {
        // Arrange
        string? capturedCorrelationId = null;
        var middleware = new CorrelationIdMiddleware(next: context =>
        {
            capturedCorrelationId = context.Items["CorrelationId"]?.ToString();
            return Task.CompletedTask;
        });

        var httpContext = new DefaultHttpContext();

        // Act
        await middleware.InvokeAsync(httpContext);

        // Assert
        capturedCorrelationId.Should().NotBeNullOrEmpty();
        Guid.TryParse(capturedCorrelationId, out _).Should().BeTrue("generated correlation ID should be a valid GUID");
    }

    [Fact]
    public async Task InvokeAsync_PassesThroughExistingCorrelationId_WhenHeaderPresent()
    {
        // Arrange
        const string existingId = "my-existing-correlation-id";
        string? capturedCorrelationId = null;
        var middleware = new CorrelationIdMiddleware(next: context =>
        {
            capturedCorrelationId = context.Items["CorrelationId"]?.ToString();
            return Task.CompletedTask;
        });

        var httpContext = new DefaultHttpContext();
        httpContext.Request.Headers["X-Correlation-Id"] = existingId;

        // Act
        await middleware.InvokeAsync(httpContext);

        // Assert
        capturedCorrelationId.Should().Be(existingId);
    }

    [Fact]
    public async Task InvokeAsync_SetsCorrelationIdOnResponseHeader()
    {
        // Arrange
        var middleware = new CorrelationIdMiddleware(next: context =>
        {
            return Task.CompletedTask;
        });

        var httpContext = new DefaultHttpContext();

        // Act
        await middleware.InvokeAsync(httpContext);

        // Assert
        httpContext.Response.Headers["X-Correlation-Id"].ToString().Should().NotBeNullOrEmpty();
    }
}
