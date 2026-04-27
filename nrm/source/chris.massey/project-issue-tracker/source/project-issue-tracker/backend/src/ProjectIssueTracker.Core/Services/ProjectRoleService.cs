using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Core.Services;

public class ProjectRoleService
{
    private readonly IProjectRoleRepository _repo;
    private readonly ISessionContext _session;

    public ProjectRoleService(IProjectRoleRepository repo, ISessionContext session)
    {
        _repo = repo;
        _session = session;
    }

    public async Task<List<ProjectRoleDto>> GetProjectRolesAsync(bool activeOnly = false)
    {
        var roles = await _repo.GetAllAsync(activeOnly);
        return roles.Select(ToDto).ToList();
    }

    public async Task<ProjectRoleDto> GetProjectRoleByIdAsync(int id)
    {
        var role = await _repo.GetByIdAsync(id);
        if (role is null)
            throw new EntityNotFoundException($"ProjectRole {id} not found.");
        return ToDto(role);
    }

    public async Task<ProjectRoleDto> CreateProjectRoleAsync(CreateProjectRoleRequest request)
    {
        if (!_session.IsApplicationAdmin())
            throw new UnauthorizedAccessException("Only application admins can create project roles.");

        var role = new ProjectRole
        {
            Name = request.Name,
            Description = request.Description,
            IsActive = true,
            CreatedByUpn = _session.UserUpn,
            CreatedDate = DateTime.UtcNow
        };

        var created = await _repo.CreateAsync(role);
        return ToDto(created);
    }

    public async Task<ProjectRoleDto> UpdateProjectRoleAsync(int id, UpdateProjectRoleRequest request)
    {
        var role = await _repo.GetByIdAsync(id);
        if (role is null)
            throw new EntityNotFoundException($"ProjectRole {id} not found.");
        if (!_session.IsApplicationAdmin())
            throw new UnauthorizedAccessException("Only application admins can update project roles.");

        role.Name = request.Name;
        role.Description = request.Description;

        var updated = await _repo.UpdateAsync(role);
        return ToDto(updated);
    }

    public async Task<ProjectRoleDto> PatchProjectRoleStatusAsync(int id, bool isActive)
    {
        var role = await _repo.GetByIdAsync(id);
        if (role is null)
            throw new EntityNotFoundException($"ProjectRole {id} not found.");
        if (!_session.IsApplicationAdmin())
            throw new UnauthorizedAccessException("Only application admins can update project roles.");

        role.IsActive = isActive;
        var updated = await _repo.UpdateAsync(role);
        return ToDto(updated);
    }

    private static ProjectRoleDto ToDto(ProjectRole role) =>
        new(role.Id, role.Name, role.Description, role.IsActive);
    public async Task DeleteProjectRoleAsync(int id)
    {
        var role = await _repo.GetByIdAsync(id);
        if (role is null)
            throw new EntityNotFoundException($"ProjectRole {id} not found.");
        if (!_session.IsApplicationAdmin())
            throw new UnauthorizedAccessException("Only application admins can delete project roles.");

        await _repo.DeleteAsync(id);
    }

}