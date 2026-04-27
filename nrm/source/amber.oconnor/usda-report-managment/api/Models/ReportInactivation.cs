namespace UsdaReportManagement.Api.Models;

public class ReportInactivation
{
    public Guid InactivationId { get; set; }
    public Guid ReportId { get; set; }
    public DateTimeOffset InactivatedDate { get; set; }
    public string InactivatedByUpn { get; set; } = string.Empty;
    public string InactivatedByDisplayName { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;

    public UsdaReport Report { get; set; } = null!;
}
