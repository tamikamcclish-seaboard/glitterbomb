namespace Award.Api.Models;

public enum ExportLineStatus
{
    Included,
    Skipped,
    Error
}

public class PayrollExportLine
{
    public int Id { get; set; }
    public int PayrollExportId { get; set; }
    public int RewardTransactionId { get; set; }
    public ExportLineStatus Status { get; set; } = ExportLineStatus.Included;
    public string? ErrorMessage { get; set; }

    public PayrollExport PayrollExport { get; set; } = null!;
    public RewardTransaction RewardTransaction { get; set; } = null!;
}
