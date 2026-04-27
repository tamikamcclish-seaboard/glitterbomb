using StarLog.Api.DTOs.Tasks;
using StarLog.Api.Models;

namespace StarLog.Api.Mappings;

public static class TaskItemMappings
{
    public static TaskItemDto ToDto(this TaskItem taskItem)
    {
        return new TaskItemDto
        {
            Id = taskItem.Id,
            Name = taskItem.Name,
            Category = taskItem.Category.ToString(),
            ProjectId = taskItem.ProjectId,
            ProjectName = taskItem.Project?.Name,
            IsActive = taskItem.IsActive,
            CreatedAt = taskItem.CreatedAt,
            UpdatedAt = taskItem.UpdatedAt
        };
    }
}
