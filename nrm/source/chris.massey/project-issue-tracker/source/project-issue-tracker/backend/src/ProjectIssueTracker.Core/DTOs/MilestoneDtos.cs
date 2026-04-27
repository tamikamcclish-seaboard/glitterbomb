namespace ProjectIssueTracker.Core.DTOs;

public record MilestoneDetailDto(
    int Id,
    int ProjectId,
    string Name,
    string? Description,
    string Status,
    DateTime? StartDate,
    DateTime? TargetDate,
    int? PredecessorMilestoneId,
    string? PredecessorMilestoneName,
    int OpenLinkedIssueCount
);

public record CreateMilestoneRequest(
    string Name,
    string? Description,
    DateTime? StartDate,
    DateTime? TargetDate,
    int? PredecessorMilestoneId
);

public record UpdateMilestoneRequest(
    string Name,
    string? Description,
    DateTime? StartDate,
    DateTime? TargetDate,
    int? PredecessorMilestoneId
);
