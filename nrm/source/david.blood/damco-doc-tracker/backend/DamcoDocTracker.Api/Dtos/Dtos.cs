using System.ComponentModel.DataAnnotations;

namespace DamcoDocTracker.Api.Dtos;

public record CreateDocumentDto
{
    [Required, MaxLength(255)]
    public string Name { get; init; } = string.Empty;

    [Required, MaxLength(50)]
    public string DocumentType { get; init; } = string.Empty;

    [Required]
    public DateOnly DateReceived { get; init; }

    [MaxLength(2000)]
    public string? Notes { get; init; }
}

public record UpdateStatusDto
{
    [MaxLength(2000)]
    public string? Comment { get; init; }
}

public record CreateCommentDto
{
    [Required, MaxLength(2000)]
    public string Body { get; init; } = string.Empty;
}

public record DocumentListDto(
    int Id,
    string Name,
    string DocumentType,
    string CurrentStatus,
    DateTime UpdatedAt
);

public record DocumentDto(
    int Id,
    string Name,
    string DocumentType,
    DateOnly DateReceived,
    string? Notes,
    string CurrentStatus,
    DateTime CreatedAt,
    string CreatedBy,
    DateTime UpdatedAt,
    List<StatusHistoryDto> StatusHistory,
    List<CommentDto> Comments
);

public record StatusHistoryDto(
    int Id,
    string Status,
    string ChangedBy,
    DateTime ChangedAt,
    string? Comment
);

public record CommentDto(
    int Id,
    string Body,
    string AuthorName,
    string AuthorEmail,
    DateTime CreatedAt
);

public record StatusBreakdownDto(string Status, int Count);

public record AgingDocumentDto(int Id, string Name, string DocumentType, string CurrentStatus, int DaysAging);

public record ReportMetricsDto(
    double? AvgResponseTimeDays,
    int TotalDocuments,
    int AgingDocumentCount,
    List<StatusBreakdownDto> StatusBreakdown,
    List<AgingDocumentDto> AgingDocuments
);

public record NotificationDto(
    int AgingCount,
    int ThresholdDays,
    List<AgingDocumentDto> AgingDocuments
);
