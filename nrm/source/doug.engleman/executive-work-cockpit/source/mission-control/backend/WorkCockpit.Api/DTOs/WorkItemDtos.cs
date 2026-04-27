namespace WorkCockpit.Api.DTOs;

public record WorkItemListDto(
    Guid Id,
    string Title,
    string? SourceOrigin,
    string Status,
    string Priority,
    string? AssigneeId,
    string? AssigneeName,
    int? ExpectedUpdateCadenceDays,
    DateTimeOffset CreatedAt,
    DateTimeOffset? LastUpdateLoggedAt,
    int TotalLifecycleDays,
    int TotalActiveTimeDays,
    int TimeInCurrentStatusDays,
    int HoldCycleCount,
    int? DaysSinceLastUpdate,
    bool IsDecay,
    bool IsOverdueOnHold,
    string[] RiskFlags,
    string AgingBand,
    string? ClosureNote,
    DateTimeOffset? DueDate
);

public record WorkItemDetailDto(
    Guid Id,
    string Title,
    string? SourceOrigin,
    string Status,
    string Priority,
    string? Description,
    string? AssigneeId,
    string? AssigneeName,
    int? ExpectedUpdateCadenceDays,
    DateTimeOffset CreatedAt,
    DateTimeOffset? LastUpdateLoggedAt,
    string CreatedByDisplayName,
    int TotalLifecycleDays,
    int TotalActiveTimeDays,
    int TimeInCurrentStatusDays,
    int HoldCycleCount,
    int? DaysSinceLastUpdate,
    bool IsDecay,
    bool IsOverdueOnHold,
    string[] RiskFlags,
    string AgingBand,
    string? ClosureNote,
    DateTimeOffset? DueDate,
    DateTimeOffset? DelegatedAt,
    IEnumerable<UpdateLogEntryDto> UpdateLog,
    IEnumerable<StatusHistoryDto> StatusHistories
);

public record CreateWorkItemDto(
    string Title,
    string? SourceOrigin,
    string Priority,
    string? Description,
    string? AssigneeId,
    string? AssigneeName,
    int? ExpectedUpdateCadenceDays,
    DateTimeOffset? DueDate
);

public record UpdateWorkItemDto(
    string? Title,
    string? SourceOrigin,
    string? Priority,
    string? Description,
    string? AssigneeId,
    string? AssigneeName,
    int? ExpectedUpdateCadenceDays,
    DateTimeOffset? DueDate
);

public record TransitionDto(string ToStatus, string? HoldReason, string? ClosureNote);

public record CreateUpdateDto(string EntryText, string? ToStatus);

public record NudgeDto(string? Message);

public record UpdateLogEntryDto(
    Guid Id,
    string EntryType,
    string EntryText,
    string AuthorUserId,
    string AuthorDisplayName,
    DateTimeOffset CreatedAt
);

public record StatusHistoryDto(
    Guid Id,
    string? FromStatus,
    string ToStatus,
    DateTimeOffset TransitionedAt,
    string TransitionedByUserId,
    string? HoldReason,
    string? HoldContextSnapshot
);

public record SettingsDto(int HoldThresholdDays, int DefaultExpectedCadenceDays);

public record CurrentUserDto(string UserId, string DisplayName, string[] Roles);
