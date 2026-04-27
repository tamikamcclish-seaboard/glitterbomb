namespace Award.Api.DTOs.Payroll;

public record PayrollExportListDto(
    int Id,
    string TargetSystem,
    string ExportMethod,
    string Status,
    int TransactionCount,
    decimal TotalAmount,
    DateTime? StartedAt,
    DateTime? CompletedAt,
    string? ErrorMessage
);

public record PayrollExportDetailDto(
    int Id,
    string TargetSystem,
    string ExportMethod,
    string Status,
    int TransactionCount,
    decimal TotalAmount,
    string? FilePath,
    DateTime? StartedAt,
    DateTime? CompletedAt,
    string? ErrorMessage,
    IReadOnlyList<PayrollExportLineDto> Lines
);

public record PayrollExportLineDto(
    int Id,
    int RewardTransactionId,
    string EmployeeName,
    string AdpEmployeeId,
    string FileNumber,
    decimal Amount,
    string CostCenter,
    string PayGroup,
    string Status,
    string? ErrorMessage
);

public record TriggerExportDto
{
    public string TargetSystem { get; init; } = "ADP"; // ADP, UKG, Both
}
