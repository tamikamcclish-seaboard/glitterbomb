using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Core.Services;

public class ProjectService
{
    private readonly IProjectRepository _repo;
    private readonly ISessionContext _session;

    public ProjectService(IProjectRepository repo, ISessionContext session)
    {
        _repo = repo;
        _session = session;
    }

    public async Task<List<ProjectSummaryDto>> GetProjectsAsync()
    {
        var projects = await _repo.GetAllAsync(_session.UserUpn, _session.IsApplicationAdmin());
        return projects.Select(ToSummaryDto).ToList();
    }

    public async Task<ProjectDetailDto> GetProjectByIdAsync(int id)
    {
        var project = await _repo.GetByIdAsync(id);
        if (project is null)
            throw new EntityNotFoundException($"Project {id} not found.");
        if (!_session.IsApplicationAdmin() && !_session.CanReadProject(id))
            throw new UnauthorizedAccessException($"Access denied to project {id}.");
        return ToDetailDto(project);
    }

    public async Task<ProjectDetailDto> GetProjectByCodeAsync(string code)
    {
        var project = await _repo.GetByCodeAsync(code);
        if (project is null)
            throw new EntityNotFoundException($"Project '{code}' not found.");
        if (!_session.IsApplicationAdmin() && !_session.CanReadProject(project.Id))
            throw new UnauthorizedAccessException($"Access denied to project '{code}'.");
        return ToDetailDto(project);
    }

    public async Task<ProjectDetailDto> CreateProjectAsync(CreateProjectRequest request)
    {
        if (!_session.IsApplicationAdmin())
            throw new UnauthorizedAccessException("Only application admins can create projects.");

        if (!Enum.TryParse<ProjectStatus>(request.Status, out var status))
            throw new ArgumentException($"Invalid project status: '{request.Status}'.");

        var project = new Project
        {
            ProjectCode = request.ProjectCode,
            Name = request.Name,
            Description = request.Description,
            Status = status,
            StartDate = request.StartDate,
            TargetEndDate = request.TargetEndDate,
            ProjectManagerUpn = request.ProjectManagerUpn,
            CreatedByUpn = _session.UserUpn,
            CreatedDate = DateTime.UtcNow
        };

        var created = await _repo.CreateAsync(project);
        return ToDetailDto(created);
    }

    public async Task<ProjectDetailDto> UpdateProjectAsync(int id, UpdateProjectRequest request)
    {
        var project = await _repo.GetByIdAsync(id);
        if (project is null)
            throw new EntityNotFoundException($"Project {id} not found.");
        if (!_session.IsAdminOnProject(id))
            throw new UnauthorizedAccessException($"Only project admins can update project {id}.");

        if (!Enum.TryParse<ProjectStatus>(request.Status, out var status))
            throw new ArgumentException($"Invalid project status: '{request.Status}'.");

        project.Name = request.Name;
        project.Description = request.Description;
        project.Status = status;
        project.StartDate = request.StartDate;
        project.TargetEndDate = request.TargetEndDate;
        project.ProjectManagerUpn = request.ProjectManagerUpn;

        var updated = await _repo.UpdateAsync(project);
        return ToDetailDto(updated);
    }

    public async Task<ProjectDetailDto> PatchProjectStatusAsync(int id, string status)
    {
        var project = await _repo.GetByIdAsync(id);
        if (project is null)
            throw new EntityNotFoundException($"Project {id} not found.");
        if (!_session.IsAdminOnProject(id))
            throw new UnauthorizedAccessException($"Only project admins can update project {id}.");

        if (!Enum.TryParse<ProjectStatus>(status, out var parsed))
            throw new ArgumentException($"Invalid project status: '{status}'.");

        project.Status = parsed;
        var updated = await _repo.UpdateAsync(project);
        return ToDetailDto(updated);
    }

    private static ProjectSummaryDto ToSummaryDto(Project project) => new(
        project.Id,
        project.ProjectCode,
        project.Name,
        project.Description,
        project.Status.ToString(),
        project.StartDate,
        project.TargetEndDate,
        project.ProjectManagerUpn,
        project.CreatedByUpn,
        project.CreatedDate,
        project.Issues.Count(i => i.Status != IssueStatus.Resolved && i.Status != IssueStatus.Closed),
        project.ProjectTeams.Select(pt => pt.Team?.Name ?? string.Empty).ToList());

    private static ProjectDetailDto ToDetailDto(Project project) => new(
        project.Id,
        project.ProjectCode,
        project.Name,
        project.Description,
        project.Status.ToString(),
        project.StartDate,
        project.TargetEndDate,
        project.ProjectManagerUpn,
        project.CreatedByUpn,
        project.CreatedDate,
        project.Milestones.Select(m => new MilestoneSummaryDto(
            m.Id,
            m.Name,
            m.Status.ToString(),
            m.StartDate,
            m.TargetDate)).ToList(),
        project.ProjectMembers.Where(pm => pm.IsActive).Select(pm => new ProjectMemberSummaryDto(
            pm.Id,
            pm.UserUpn,
            pm.DisplayName,
            pm.Role,
            pm.IsActive)).ToList());
}
