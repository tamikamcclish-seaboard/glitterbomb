using StarLog.Api.DTOs.Projects;
using StarLog.Api.Models;

namespace StarLog.Api.Mappings;

public static class ProjectMappings
{
    public static ProjectDto ToDto(this Project project)
    {
        return new ProjectDto
        {
            Id = project.Id,
            Name = project.Name,
            IsActive = project.IsActive,
            CreatedAt = project.CreatedAt,
            UpdatedAt = project.UpdatedAt
        };
    }
}
