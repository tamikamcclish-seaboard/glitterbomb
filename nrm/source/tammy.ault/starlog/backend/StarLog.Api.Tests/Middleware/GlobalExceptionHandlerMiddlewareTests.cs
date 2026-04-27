using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using NSubstitute;
using StarLog.Api.Middleware;
using Xunit;

namespace StarLog.Api.Tests.Middleware;

public class GlobalExceptionHandlerMiddlewareTests
{
    private readonly ILogger<GlobalExceptionHandlerMiddleware> _logger;

    public GlobalExceptionHandlerMiddlewareTests()
    {
        _logger = Substitute.For<ILogger<GlobalExceptionHandlerMiddleware>>();
    }

    [Fact]
    public async Task InvokeAsync_ReturnsGenericErrorMessage_WithCorrelationId_OnException()
    {
        // Arrange
        const string correlationId = "test-correlation-123";
        var middleware = new GlobalExceptionHandlerMiddleware(
            next: _ => throw new InvalidOperationException("Something broke"),
            _logger);

        var httpContext = new DefaultHttpContext();
        httpContext.Items["CorrelationId"] = correlationId;
        httpContext.Response.Body = new MemoryStream();

        // Act
        await middleware.InvokeAsync(httpContext);

        // Assert
        httpContext.Response.StatusCode.Should().Be(500);
        httpContext.Response.ContentType.Should().Be("application/json");

        httpContext.Response.Body.Seek(0, SeekOrigin.Begin);
        var json = await new StreamReader(httpContext.Response.Body).ReadToEndAsync();
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;

        root.GetProperty("error").GetString().Should().Be("Internal server error");
        root.GetProperty("correlationId").GetString().Should().Be(correlationId);
    }

    [Fact]
    public async Task InvokeAsync_UsesTraceIdentifier_WhenCorrelationIdNotInItems()
    {
        // Arrange
        var middleware = new GlobalExceptionHandlerMiddleware(
            next: _ => throw new Exception("Unexpected error"),
            _logger);

        var httpContext = new DefaultHttpContext();
        httpContext.TraceIdentifier = "trace-abc-456";
        httpContext.Response.Body = new MemoryStream();

        // Act
        await middleware.InvokeAsync(httpContext);

        // Assert
        httpContext.Response.Body.Seek(0, SeekOrigin.Begin);
        var json = await new StreamReader(httpContext.Response.Body).ReadToEndAsync();
        using var doc = JsonDocument.Parse(json);

        doc.RootElement.GetProperty("correlationId").GetString().Should().Be("trace-abc-456");
    }

    [Fact]
    public async Task InvokeAsync_PassesThrough_WhenNoException()
    {
        // Arrange
        var wasCalled = false;
        var middleware = new GlobalExceptionHandlerMiddleware(
            next: _ =>
            {
                wasCalled = true;
                return Task.CompletedTask;
            },
            _logger);

        var httpContext = new DefaultHttpContext();

        // Act
        await middleware.InvokeAsync(httpContext);

        // Assert
        wasCalled.Should().BeTrue();
        httpContext.Response.StatusCode.Should().Be(200);
    }
}
