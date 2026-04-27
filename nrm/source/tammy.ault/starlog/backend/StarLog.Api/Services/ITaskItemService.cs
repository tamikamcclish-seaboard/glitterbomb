using StarLog.Api.DTOs.Tasks;
using StarLog.Api.Models.Enums;

namespace StarLog.Api.Services;

public interface ITaskItemService
{
    Task<List<TaskItemDto>> GetTasksAsync(TaskCategory? category, int? projectId, bool includeInactive);
    Task<TaskItemDto?> GetTaskByIdAsync(int id);
    Task<TaskItemDto> CreateTaskAsync(CreateTaskItemDto dto);
    Task<TaskItemDto?> UpdateTaskAsync(int id, UpdateTaskItemDto dto);
    Task<TaskItemDto?> ToggleTaskStatusAsync(int id, bool isActive);
}
