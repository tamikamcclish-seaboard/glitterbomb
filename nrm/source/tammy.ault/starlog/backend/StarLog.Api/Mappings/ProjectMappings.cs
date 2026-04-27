using StarLog.Api.DTOs.Projects;
using StarLog.Api.Models;

namespace StarLog.Api.Mappings;

public static class ProjectMappings
{
    public static ProjectDto ToDto(this Project project, decimal actualHours = 0)
    {
        return new ProjectDto
        {
            Id = project.Id,
            Name = project.Name,
            IsActive = project.IsActive,
            AllocatedHours = project.AllocatedHours,
            ActualHours = actualHours,
            RemainingHours = project.AllocatedHours.HasValue
                ? project.AllocatedHours.Value - actualHours
                : null,
            CreatedAt = project.CreatedAt,
            UpdatedAt = project.UpdatedAt
        };
    }
}
