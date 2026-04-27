using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using UsdaReportManagement.Api.Auth;
using UsdaReportManagement.Api.Data;
using UsdaReportManagement.Api.Models;
using UsdaReportManagement.Api.Services;

namespace UsdaReportManagement.Api.Endpoints;

public static class InactivationsEndpoints
{
    public static IEndpointRouteBuilder MapInactivationsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/reports")
            .AddEndpointFilter<RequireAuthFilter>()
            .WithTags("Inactivations");

        // POST /api/reports/{id}/inactivate
        group.MapPost("/{id:guid}/inactivate", async (
            Guid id,
            InactivateReportRequest request,
            IReportService svc,
            HttpContext ctx,
            CancellationToken ct) =>
        {
            var user = ctx.GetUserIdentity()!;
            await svc.InactivateAsync(id, request.Reason, user, ct);
            return Results.Ok(new { message = "Report inactivated successfully." });
        })
        .WithName("InactivateReport")
        .Produces(200)
        .Produces<ErrorResponse>(400)
        .Produces<ErrorResponse>(404)
        .AddEndpointFilter<ValidationFilter<InactivateReportRequest>>();

        // POST /api/reports/{id}/trigger — fire-and-forget notebook trigger
        // Accepts optional request body with startDate/endDate parameters
        group.MapPost("/{id:guid}/trigger", async (
            Guid id,
            TriggerReportRequest? request,
            IFabricService fabric,
            AppDbContext db,
            ILoggerFactory loggerFactory,
            HttpContext ctx,
            CancellationToken ct) =>
        {
            var logger = loggerFactory.CreateLogger("InactivationsEndpoints");

            // Fetch the report to get its SlugId
            var report = await db.UsdaReports
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.ReportId == id, ct);

            if (report is null)
            {
                ctx.Response.StatusCode = 404;
                ctx.Response.ContentType = "application/json";
                await ctx.Response.WriteAsync(JsonSerializer.Serialize(new { error = $"Report {id} not found." }));
                return;
            }

            string? runId = null;
            try
            {
                runId = await fabric.TriggerNotebookAsync(
                    id,
                    report.SlugId,
                    request?.StartDate,
                    request?.EndDate,
                    report.Frequency,
                    ct);
            }
            catch (Exception ex)
            {
                logger.LogWarning(
                    ex,
                    "Fabric notebook trigger failed for report {ReportId} (slug: {SlugId}) — non-blocking",
                    id,
                    report.SlugId);
            }
            ctx.Response.StatusCode = 202;
            ctx.Response.Headers.Location = $"/api/reports/{id}/trigger";
            ctx.Response.ContentType = "application/json";
            await ctx.Response.WriteAsync(JsonSerializer.Serialize(new { runId, triggered = runId is not null }));
        })
        .WithName("TriggerReport")
        .Produces(202)
        .Produces<ErrorResponse>(404);

        // GET /api/reports/runs/{runId}/status — check Fabric job status
        group.MapGet("/runs/{runId}/status", async (
            string runId,
            IFabricService fabric,
            HttpContext ctx,
            CancellationToken ct) =>
        {
            var status = await fabric.GetJobStatusAsync(runId, ct);

            ctx.Response.ContentType = "application/json";
            await ctx.Response.WriteAsync(JsonSerializer.Serialize(new { runId, status = status ?? "Unknown" }));
        })
        .WithName("GetRunStatus")
        .Produces(200);

        return app;
    }
}
