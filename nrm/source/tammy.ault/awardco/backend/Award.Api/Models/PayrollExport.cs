namespace Award.Api.Models;

public enum ExportTargetSystem
{
    ADP,
    UKG
}

public enum ExportMethod
{
    API,
    SFTP,
    ManualCSV
}

public enum ExportStatus
{
    Pending,
    InProgress,
    Completed,
    Failed
}

public class PayrollExport
{
    public int Id { get; set; }
    public ExportTargetSystem TargetSystem { get; set; }
    public ExportMethod ExportMethod { get; set; }
    public ExportStatus Status { get; set; } = ExportStatus.Pending;
    public int TransactionCount { get; set; }
    public decimal TotalAmount { get; set; }
    public string? FilePath { get; set; }
    public string? ErrorMessage { get; set; }
    public DateTime? StartedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<PayrollExportLine> Lines { get; set; } = new List<PayrollExportLine>();
}
