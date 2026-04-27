using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Core.Services;

public class MemberService
{
    private readonly IProjectMemberRepository _repo;
    private readonly ISessionContext _session;

    public MemberService(IProjectMemberRepository repo, ISessionContext session)
    {
        _repo = repo;
        _session = session;
    }

    public async Task<List<ProjectMemberDetailDto>> GetMembersAsync(int projectId, bool activeOnly = true)
    {
        if (!_session.IsApplicationAdmin() && !_session.CanReadProject(projectId))
            throw new UnauthorizedAccessException($"Access denied to project {projectId}.");

        var members = await _repo.GetByProjectAsync(projectId, activeOnly);
        return members.Select(ToDetailDto).ToList();
    }

    public async Task<ProjectMemberDetailDto> AddMemberAsync(int projectId, AddMemberRequest request)
    {
        if (!_session.IsAdminOnProject(projectId))
            throw new UnauthorizedAccessException($"Only project admins can add members to project {projectId}.");

        if (!SessionConstants.AllRoles.Contains(request.Role))
            throw new ArgumentException($"Invalid role: '{request.Role}'. Must be one of: {string.Join(", ", SessionConstants.AllRoles)}.");

        // Check for an existing record (active or inactive)
        var existing = await _repo.GetByUpnAndProjectAsync(request.UserUpn, projectId);
        if (existing is not null)
        {
            if (existing.IsActive)
                throw new InvalidOperationException($"{request.UserUpn} is already an active member of this project.");

            // Reactivate the soft-deleted member with new role/assignments
            existing.IsActive = true;
            existing.Role = request.Role;
            existing.DisplayName = request.DisplayName;
            existing.ProjectMemberRoles = request.ProjectRoleIds
                .Select(id => new ProjectMemberRole
                {
                    ProjectMemberId = existing.Id,
                    ProjectRoleId = id,
                    AssignedByUpn = _session.UserUpn,
                    AssignedDate = DateTime.UtcNow
                })
                .ToList();

            var reactivated = await _repo.UpdateAsync(existing);
            return ToDetailDto(reactivated);
        }

        var member = new ProjectMember
        {
            ProjectId = projectId,
            UserUpn = request.UserUpn,
            DisplayName = request.DisplayName,
            Role = request.Role,
            AddedByUpn = _session.UserUpn,
            AddedDate = DateTime.UtcNow,
            IsActive = true,
            ProjectMemberRoles = request.ProjectRoleIds
                .Select(id => new ProjectMemberRole
                {
                    ProjectRoleId = id,
                    AssignedByUpn = _session.UserUpn,
                    AssignedDate = DateTime.UtcNow
                })
                .ToList()
        };

        var created = await _repo.CreateAsync(member);
        return ToDetailDto(created);
    }
    public async Task<ProjectMemberDetailDto> UpdateMemberAsync(int projectId, int memberId, UpdateMemberRequest request)
    {
        if (!_session.IsAdminOnProject(projectId))
            throw new UnauthorizedAccessException($"Only project admins can update members on project {projectId}.");

        var member = await _repo.GetByIdAsync(memberId);
        if (member is null || member.ProjectId != projectId)
            throw new EntityNotFoundException($"Member {memberId} not found on project {projectId}.");

        if (!SessionConstants.AllRoles.Contains(request.Role))
            throw new ArgumentException($"Invalid role: '{request.Role}'. Must be one of: {string.Join(", ", SessionConstants.AllRoles)}.");

        member.Role = request.Role;
        member.ProjectMemberRoles = request.ProjectRoleIds
            .Select(id => new ProjectMemberRole
            {
                ProjectMemberId = memberId,
                ProjectRoleId = id,
                AssignedByUpn = _session.UserUpn,
                AssignedDate = DateTime.UtcNow
            })
            .ToList();

        var updated = await _repo.UpdateAsync(member);
        return ToDetailDto(updated);
    }

    public async Task RemoveMemberAsync(int projectId, int memberId)
    {
        if (!_session.IsAdminOnProject(projectId))
            throw new UnauthorizedAccessException($"Only project admins can remove members from project {projectId}.");

        var member = await _repo.GetByIdAsync(memberId);
        if (member is null || member.ProjectId != projectId)
            throw new EntityNotFoundException($"Member {memberId} not found on project {projectId}.");

        member.IsActive = false;
        await _repo.UpdateAsync(member);
    }

    private static ProjectMemberDetailDto ToDetailDto(ProjectMember member) => new(
        member.Id,
        member.ProjectId,
        member.UserUpn,
        member.DisplayName,
        member.Role,
        member.IsActive,
        member.AddedByUpn,
        member.AddedDate,
        member.ProjectMemberRoles?.Select(r => r.ProjectRole?.Name ?? string.Empty).ToList() ?? []);
}
