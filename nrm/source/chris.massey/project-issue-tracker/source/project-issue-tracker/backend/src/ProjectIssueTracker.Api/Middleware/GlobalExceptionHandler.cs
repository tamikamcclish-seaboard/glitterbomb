using FluentValidation;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.Exceptions;

namespace ProjectIssueTracker.Api.Middleware;

public class GlobalExceptionHandler : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        switch (exception)
        {
            case EntityNotFoundException notFound:
                httpContext.Response.StatusCode = StatusCodes.Status404NotFound;
                await httpContext.Response.WriteAsJsonAsync(
                    new { error = notFound.Message }, cancellationToken);
                return true;

            case UnauthorizedAccessException:
                httpContext.Response.StatusCode = StatusCodes.Status403Forbidden;
                await httpContext.Response.WriteAsJsonAsync(
                    new { error = "Access denied" }, cancellationToken);
                return true;

            case ConcurrencyConflictException:
                httpContext.Response.StatusCode = StatusCodes.Status409Conflict;
                await httpContext.Response.WriteAsJsonAsync(
                    new { error = "Conflict — resource was modified by another user" }, cancellationToken);
                return true;

            case ValidationException validationEx:
                httpContext.Response.StatusCode = StatusCodes.Status400BadRequest;
                var errors = validationEx.Errors
                    .Select(e => e.ErrorMessage)
                    .ToList();
                await httpContext.Response.WriteAsJsonAsync(
                    new { errors }, cancellationToken);
                return true;

            case FileSizeExceededException fileSizeEx:
                httpContext.Response.StatusCode = StatusCodes.Status400BadRequest;
                await httpContext.Response.WriteAsJsonAsync(
                    new { error = fileSizeEx.Message }, cancellationToken);
                return true;

            case InvalidOperationException invalidOp:
                httpContext.Response.StatusCode = StatusCodes.Status400BadRequest;
                await httpContext.Response.WriteAsJsonAsync(
                    new { error = invalidOp.Message }, cancellationToken);
                return true;

            default:
                _logger.LogError(exception, "Unhandled exception: {Message}", exception.Message);
                httpContext.Response.StatusCode = StatusCodes.Status500InternalServerError;
                await httpContext.Response.WriteAsJsonAsync(
                    new { error = "An unexpected error occurred" }, cancellationToken);
                return true;
        }
    }
}
