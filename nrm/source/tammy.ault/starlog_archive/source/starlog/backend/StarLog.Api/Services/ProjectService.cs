using StarLog.Api.DTOs.Projects;
using StarLog.Api.Mappings;
using StarLog.Api.Models;
using StarLog.Api.Repositories;

namespace StarLog.Api.Services;

public class ProjectService : IProjectService
{
    private readonly IProjectRepository _projectRepository;

    public ProjectService(IProjectRepository projectRepository)
    {
        _projectRepository = projectRepository;
    }

    public async Task<List<ProjectDto>> GetProjectsAsync(bool includeInactive)
    {
        var projects = await _projectRepository.GetAllAsync(includeInactive);
        return projects.Select(p => p.ToDto()).ToList();
    }

    public async Task<ProjectDto?> GetProjectByIdAsync(int id)
    {
        var project = await _projectRepository.GetByIdAsync(id);
        return project?.ToDto();
    }

    public async Task<ProjectDto> CreateProjectAsync(CreateProjectDto dto)
    {
        var existing = await _projectRepository.GetByNameAsync(dto.Name);
        if (existing is not null)
            throw new InvalidOperationException($"A project with the name '{dto.Name}' already exists.");

        var project = new Project
        {
            Name = dto.Name
        };

        await _projectRepository.AddAsync(project);
        return project.ToDto();
    }

    public async Task<ProjectDto?> UpdateProjectAsync(int id, UpdateProjectDto dto)
    {
        var project = await _projectRepository.GetByIdAsync(id);
        if (project is null)
            return null;

        var existing = await _projectRepository.GetByNameAsync(dto.Name);
        if (existing is not null && existing.Id != id)
            throw new InvalidOperationException($"A project with the name '{dto.Name}' already exists.");

        project.Name = dto.Name;
        await _projectRepository.UpdateAsync(project);

        return project.ToDto();
    }

    public async Task<ProjectDto?> DeactivateProjectAsync(int id)
    {
        var project = await _projectRepository.GetByIdAsync(id);
        if (project is null)
            return null;

        project.IsActive = false;
        await _projectRepository.UpdateAsync(project);

        return project.ToDto();
    }

    public async Task<ProjectDto?> ActivateProjectAsync(int id)
    {
        var project = await _projectRepository.GetByIdAsync(id);
        if (project is null)
            return null;

        project.IsActive = true;
        await _projectRepository.UpdateAsync(project);

        return project.ToDto();
    }
}
