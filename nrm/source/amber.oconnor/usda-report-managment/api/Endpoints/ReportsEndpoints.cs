using UsdaReportManagement.Api.Auth;
using UsdaReportManagement.Api.Models;
using UsdaReportManagement.Api.Services;

namespace UsdaReportManagement.Api.Endpoints;

public static class ReportsEndpoints
{
    public static IEndpointRouteBuilder MapReportsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/reports")
            .AddEndpointFilter<RequireAuthFilter>()
            .WithTags("Reports");

        // GET /api/reports — returns active reports
        group.MapGet("/", async (IReportService svc, CancellationToken ct) =>
            Results.Ok(await svc.GetActiveAsync(ct)))
            .WithName("GetActiveReports")
            .Produces<IEnumerable<UsdaReport>>();

        // GET /api/reports/inactive — returns inactive reports with audit data
        group.MapGet("/inactive", async (IReportService svc, CancellationToken ct) =>
            Results.Ok(await svc.GetInactiveAsync(ct)))
            .WithName("GetInactiveReports")
            .Produces<IEnumerable<UsdaReport>>();

        // POST /api/reports — add new report
        group.MapPost("/", async (AddReportRequest request, IReportService svc, HttpContext ctx, CancellationToken ct) =>
        {
            var user = ctx.GetUserIdentity()!;
            var report = await svc.AddAsync(request, user, ct);
            return Results.Created($"/api/reports/{report.ReportId}", report);
        })
        .WithName("AddReport")
        .Produces<UsdaReport>(201)
        .Produces<ErrorResponse>(400)
        .Produces<ErrorResponse>(409)
        .AddEndpointFilter<ValidationFilter<AddReportRequest>>();

        return app;
    }
}
