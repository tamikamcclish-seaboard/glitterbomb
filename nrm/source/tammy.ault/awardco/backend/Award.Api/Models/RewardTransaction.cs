namespace Award.Api.Models;

public enum GiftType
{
    GiftCard,
    CatalogItem,
    CashPayroll
}

public enum RewardStatus
{
    Pending,
    Selected,
    Finalized,
    ExportedToPayroll
}

public class RewardTransaction
{
    public int Id { get; set; }
    public int RecognitionEventId { get; set; }
    public int EmployeeId { get; set; }
    public string EmployeeName { get; set; } = string.Empty;
    public string AdpEmployeeId { get; set; } = string.Empty;
    public string FileNumber { get; set; } = string.Empty;
    public DateTime? DateGiftReceived { get; set; }
    public decimal MonetaryAmount { get; set; }
    public GiftType? GiftType { get; set; }
    public string? GiftDetails { get; set; }
    public string CostCenter { get; set; } = string.Empty;
    public string PayGroup { get; set; } = string.Empty;
    public RewardStatus Status { get; set; } = RewardStatus.Pending;
    public string RedemptionToken { get; set; } = string.Empty;
    public DateTime TokenExpiresAt { get; set; }
    public DateTime? SelectedAt { get; set; }
    public DateTime? FinalizedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public RecognitionEvent RecognitionEvent { get; set; } = null!;
    public Employee Employee { get; set; } = null!;
    public ICollection<PayrollExportLine> PayrollExportLines { get; set; } = new List<PayrollExportLine>();
}
