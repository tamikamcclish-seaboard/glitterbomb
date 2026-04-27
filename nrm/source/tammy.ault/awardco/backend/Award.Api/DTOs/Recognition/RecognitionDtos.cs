using Award.Api.Models;

namespace Award.Api.DTOs.Recognition;

public record RecognitionEventListDto(
    int Id,
    int EmployeeId,
    string EmployeeName,
    string EventType,
    DateTime EventDate,
    int? YearsOfService,
    string DeliveryMethod,
    string DeliveryStatus,
    bool ManagerNotified,
    bool HasMonetaryReward,
    decimal? RewardAmount,
    DateTime CreatedAt,
    DateTime? ProcessedAt
);

public record RecognitionEventDetailDto(
    int Id,
    int EmployeeId,
    string EmployeeName,
    string EmployeeCostCenter,
    string EventType,
    DateTime EventDate,
    int? YearsOfService,
    string DeliveryMethod,
    string DeliveryStatus,
    bool ManagerNotified,
    DateTime? ManagerNotifiedAt,
    bool HasMonetaryReward,
    decimal? RewardAmount,
    DateTime CreatedAt,
    DateTime? ProcessedAt,
    int? RewardTransactionId,
    int? PhysicalCardId
);

public record RecognitionEventFilterDto
{
    public string? EventType { get; init; }
    public DateTime? DateFrom { get; init; }
    public DateTime? DateTo { get; init; }
    public string? DeliveryStatus { get; init; }
    public string? CostCenter { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 25;
}

public record ManualTriggerDto(DateTime Date);
