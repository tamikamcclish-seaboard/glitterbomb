namespace UsdaReportManagement.Api.Services;

public interface IFabricService
{
    /// <summary>
    /// Triggers nb_usda_mpr_bronze_ingest for the given report.
    /// Returns Fabric job run ID, or null if trigger fails.
    /// </summary>
    /// <param name="reportId">The report GUID</param>
    /// <param name="slugId">USDA report code (e.g., LM_CT150, LM_HG201)</param>
    /// <param name="startDate">Optional start date (YYYY-MM-DD). Defaults to today in the notebook.</param>
    /// <param name="endDate">Optional end date (YYYY-MM-DD). Defaults to today in the notebook.</param>
    /// <param name="ct">Cancellation token</param>
    Task<string?> TriggerNotebookAsync(
        Guid reportId,
        string slugId,
        string? startDate = null,
        string? endDate = null,
        string? frequency = null,
        CancellationToken ct = default);

    /// <summary>
    /// Gets the status of a Fabric job run.
    /// Returns status string (e.g., "InProgress", "Completed", "Failed", "Cancelled") or null if unavailable.
    /// </summary>
    Task<string?> GetJobStatusAsync(string runId, CancellationToken ct = default);
}
