namespace ProjectIssueTracker.Core.DTOs;

public record ProjectMemberDetailDto(
    int Id,
    int ProjectId,
    string UserUpn,
    string DisplayName,
    string Role,
    bool IsActive,
    string AddedByUpn,
    DateTime AddedDate,
    List<string> ProjectRoles);

public record AddMemberRequest(
    string UserUpn,
    string DisplayName,
    string Role,
    List<int> ProjectRoleIds);

public record UpdateMemberRequest(
    string Role,
    List<int> ProjectRoleIds);
