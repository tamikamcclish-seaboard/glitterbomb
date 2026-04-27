namespace StarLog.Api.DTOs.Reports;

public class UtilizationReportRow
{
    public string ResourceName { get; set; } = string.Empty;
    public string ResourceType { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public decimal TotalHoursLogged { get; set; }
    public decimal StandardHours { get; set; }
    public decimal UtilizationPercent { get; set; }
    public int WeeksWithEntries { get; set; }
    public int WeeksInPeriod { get; set; }
}
