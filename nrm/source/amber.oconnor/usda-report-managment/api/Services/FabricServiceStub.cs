namespace UsdaReportManagement.Api.Services;

public class FabricServiceStub(ILogger<FabricServiceStub> logger) : IFabricService
{
    public Task<string?> TriggerNotebookAsync(
        Guid reportId,
        string slugId,
        string? startDate = null,
        string? endDate = null,
        string? frequency = null,
        CancellationToken ct = default)
    {
        var fakeRunId = $"FAB-STUB-{Guid.NewGuid().ToString()[..8].ToUpper()}";
        logger.LogInformation(
            "FabricServiceStub: Returning fake run ID {RunId} for report {ReportId} (slug: {SlugId}, startDate: {StartDate}, endDate: {EndDate})",
            fakeRunId,
            reportId,
            slugId,
            startDate ?? "(default)",
            endDate ?? "(default)");
        return Task.FromResult<string?>(fakeRunId);
    }

    public Task<string?> GetJobStatusAsync(string runId, CancellationToken ct = default)
    {
        logger.LogInformation("FabricServiceStub: Returning fake status 'Completed' for run {RunId}", runId);
        return Task.FromResult<string?>("Completed");
    }
}
