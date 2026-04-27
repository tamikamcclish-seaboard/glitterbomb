namespace Award.Api.DTOs.Employees;

public record EmployeeListDto(
    int Id,
    string AdpEmployeeId,
    string FileNumber,
    string FirstName,
    string LastName,
    string FullName,
    string? Email,
    bool HasCompanyEmail,
    string CostCenter,
    string PayGroup,
    bool IsActive,
    DateTime HireDate,
    DateTime BirthDate,
    string? ManagerName,
    DateTime? LastSyncedAt
);

public record EmployeeDetailDto(
    int Id,
    string AdpEmployeeId,
    string FileNumber,
    string FirstName,
    string LastName,
    string FullName,
    string? Email,
    bool HasCompanyEmail,
    string CostCenter,
    string PayGroup,
    int? ManagerId,
    string? ManagerName,
    bool IsActive,
    string? EntraObjectId,
    DateTime HireDate,
    DateTime BirthDate,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    DateTime? LastSyncedAt,
    int RecognitionEventCount,
    int RewardTransactionCount
);

public record EmployeeFilterDto
{
    public string? CostCenter { get; init; }
    public bool? HasCompanyEmail { get; init; }
    public bool? IsActive { get; init; }
    public string? Search { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 25;
}

public record SyncStatusDto(
    string Status,
    DateTime? LastSyncTime,
    int? RecordsProcessed,
    string? ErrorMessage
);

public record PagedResult<T>(
    IReadOnlyList<T> Items,
    int TotalCount,
    int Page,
    int PageSize
)
{
    public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
}
