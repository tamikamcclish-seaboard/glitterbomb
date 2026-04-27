namespace ProjectIssueTracker.Core.DTOs;

public record ProjectSummaryDto(
    int Id,
    string ProjectCode,
    string Name,
    string? Description,
    string Status,
    DateTime? StartDate,
    DateTime? TargetEndDate,
    string? ProjectManagerUpn,
    string CreatedByUpn,
    DateTime CreatedDate,
    int OpenIssueCount,
    List<string> TeamNames);

public record ProjectDetailDto(
    int Id,
    string ProjectCode,
    string Name,
    string? Description,
    string Status,
    DateTime? StartDate,
    DateTime? TargetEndDate,
    string? ProjectManagerUpn,
    string CreatedByUpn,
    DateTime CreatedDate,
    List<MilestoneSummaryDto> Milestones,
    List<ProjectMemberSummaryDto> Members);

public record MilestoneSummaryDto(
    int Id,
    string Name,
    string Status,
    DateTime? StartDate,
    DateTime? TargetEndDate);

public record ProjectMemberSummaryDto(
    int Id,
    string UserUpn,
    string DisplayName,
    string Role,
    bool IsActive);

public record CreateProjectRequest(
    string ProjectCode,
    string Name,
    string? Description,
    string Status,
    DateTime? StartDate,
    DateTime? TargetEndDate,
    string? ProjectManagerUpn);

public record UpdateProjectRequest(
    string Name,
    string? Description,
    string Status,
    DateTime? StartDate,
    DateTime? TargetEndDate,
    string? ProjectManagerUpn);

public record PatchProjectStatusRequest(string Status);
