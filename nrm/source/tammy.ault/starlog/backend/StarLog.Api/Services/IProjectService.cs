using StarLog.Api.DTOs.Projects;

namespace StarLog.Api.Services;

public interface IProjectService
{
    Task<List<ProjectDto>> GetProjectsAsync(bool includeInactive);
    Task<ProjectDto?> GetProjectByIdAsync(int id);
    Task<ProjectDto> CreateProjectAsync(CreateProjectDto dto);
    Task<ProjectDto?> UpdateProjectAsync(int id, UpdateProjectDto dto);
    Task<ProjectDto?> DeactivateProjectAsync(int id);
    Task<ProjectDto?> ActivateProjectAsync(int id);
}
