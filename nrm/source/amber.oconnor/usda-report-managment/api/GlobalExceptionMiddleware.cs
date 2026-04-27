using System.Text.Json;
using UsdaReportManagement.Api.Models;
using UsdaReportManagement.Api.Services;

namespace UsdaReportManagement.Api;

public class GlobalExceptionMiddleware(RequestDelegate next, ILogger<GlobalExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (DuplicateReportNameException ex)
        {
            logger.LogWarning("Duplicate report name attempted: {Message}", ex.Message);
            context.Response.StatusCode = 409;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsync(JsonSerializer.Serialize(new ErrorResponse(ex.Message, "DUPLICATE_NAME")));
        }
        catch (ReportNotFoundException ex)
        {
            logger.LogWarning("Report not found: {Message}", ex.Message);
            context.Response.StatusCode = 404;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsync(JsonSerializer.Serialize(new ErrorResponse(ex.Message, "NOT_FOUND")));
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unhandled exception processing request {Path}", context.Request.Path);
            context.Response.StatusCode = 500;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsync(JsonSerializer.Serialize(new ErrorResponse("An unexpected error occurred.", "INTERNAL_ERROR")));
        }
    }
}
