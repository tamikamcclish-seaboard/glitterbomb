namespace ProjectIssueTracker.Core.DTOs;

public record TeamDto(int Id, string Name, string? Description, bool IsActive);

public record CreateTeamRequest(string Name, string? Description);

public record UpdateTeamRequest(string Name, string? Description);

public record PatchTeamStatusRequest(bool IsActive);

public record ProjectRoleDto(int Id, string Name, string? Description, bool IsActive);

public record CreateProjectRoleRequest(string Name, string? Description);

public record UpdateProjectRoleRequest(string Name, string? Description);

public record PatchProjectRoleStatusRequest(bool IsActive);
