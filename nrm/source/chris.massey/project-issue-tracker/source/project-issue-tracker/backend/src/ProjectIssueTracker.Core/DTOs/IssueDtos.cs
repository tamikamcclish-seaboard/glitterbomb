namespace ProjectIssueTracker.Core.DTOs;

public record IssueSummaryDto(
    int Id,
    int IssueNumber,
    int ProjectId,
    string Title,
    string Status,
    string Severity,
    string Priority,
    string Category,
    string? AssigneeUpn,
    string CreatedByUpn,
    DateTime CreatedDate,
    string? MilestoneName,
    byte[] RowVersion
);

public record IssueDetailDto(
    int Id,
    int IssueNumber,
    int ProjectId,
    string Title,
    string? Description,
    string Status,
    string Severity,
    string Priority,
    string Category,
    string? AssigneeUpn,
    string CreatedByUpn,
    DateTime CreatedDate,
    string? ResolvedByUpn,
    DateTime? ResolvedDate,
    string? ResolutionNotes,
    int? MilestoneId,
    string? MilestoneName,
    byte[] RowVersion
);

public record CreateIssueRequest(
    string Title,
    string? Description,
    string Severity,
    string Priority,
    string Category,
    string? Status,
    string? AssigneeUpn,
    int? MilestoneId
);

public record UpdateIssueRequest(
    string Title,
    string? Description,
    string Status,
    string Severity,
    string Priority,
    string Category,
    string? AssigneeUpn,
    int? MilestoneId,
    string? ResolutionNotes,
    byte[] RowVersion
);

public record IssueCommentDto(
    int Id,
    int IssueId,
    string AuthorUpn,
    string? AuthorDisplayName,
    string Body,
    DateTime CreatedDate
);

public record AddCommentRequest(string Body);

public record IssueLinkDto(
    int Id,
    int SourceIssueId,
    int TargetIssueId,
    string LinkType   // "Blocks" | "IsBlockedBy" | "Relates"
);

public record AddLinkRequest(
    string LinkType,   // "Blocks" | "IsBlockedBy" | "Relates"
    int TargetIssueId
);

public record PatchIssueStatusRequest(string Status, byte[] RowVersion);
