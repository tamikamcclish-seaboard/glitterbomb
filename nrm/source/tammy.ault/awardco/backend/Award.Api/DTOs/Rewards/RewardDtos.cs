using System.ComponentModel.DataAnnotations;

namespace Award.Api.DTOs.Rewards;

public record RewardClaimDto(
    int Id,
    string EmployeeName,
    string EventType,
    DateTime EventDate,
    int? YearsOfService,
    decimal MonetaryAmount,
    string Status,
    DateTime TokenExpiresAt
);

public record RewardSelectionDto
{
    [Required]
    [RegularExpression("^(GiftCard|CatalogItem|CashPayroll)$", ErrorMessage = "GiftType must be GiftCard, CatalogItem, or CashPayroll")]
    public string GiftType { get; init; } = string.Empty;

    [MaxLength(500)]
    public string? GiftDetails { get; init; }
}

public record RewardListDto(
    int Id,
    int EmployeeId,
    string EmployeeName,
    string AdpEmployeeId,
    string FileNumber,
    decimal MonetaryAmount,
    string? GiftType,
    string? GiftDetails,
    string CostCenter,
    string PayGroup,
    string Status,
    DateTime? DateGiftReceived,
    DateTime? SelectedAt,
    DateTime CreatedAt
);

public record RewardScheduleDto(
    int Id,
    int MilestoneYear,
    decimal RewardAmount,
    bool IsActive
);

public record RewardScheduleUpdateDto
{
    [Range(1, 50, ErrorMessage = "MilestoneYear must be between 1 and 50")]
    public int MilestoneYear { get; init; }

    [Range(0, 100000, ErrorMessage = "RewardAmount must be between 0 and 100000")]
    public decimal RewardAmount { get; init; }

    public bool IsActive { get; init; }
}
