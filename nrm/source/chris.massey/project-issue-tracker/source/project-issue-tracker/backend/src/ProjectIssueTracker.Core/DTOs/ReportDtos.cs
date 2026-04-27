namespace ProjectIssueTracker.Core.DTOs;

public record ProjectStatusReportDto(
    string ProjectCode,
    string ProjectName,
    string Status,
    string? ProjectManagerUpn,
    IReadOnlyList<string> TeamNames,
    DateTime? StartDate,
    DateTime? TargetEndDate,
    IReadOnlyList<ReportMilestoneDto> Milestones,
    IReadOnlyList<ReportIssueDto> Issues
);

public record ReportMilestoneDto(
    string Name,
    string Status,
    DateTime? StartDate,
    DateTime? TargetEndDate
);

public record ReportIssueDto(
    string IssueRef,
    string Title,
    string Status,
    string Severity,
    string Priority,
    string? AssigneeUpn,
    string? MilestoneName,
    string Category,
    DateTime CreatedDate
);
