using StarLog.Api.Models;
using StarLog.Api.Models.Enums;

namespace StarLog.Api.Repositories;

public interface ITaskItemRepository
{
    Task<List<TaskItem>> GetAllAsync(bool includeInactive);
    Task<TaskItem?> GetByIdAsync(int id);
    Task<List<TaskItem>> GetByCategoryAsync(TaskCategory category, bool includeInactive);
    Task<List<TaskItem>> GetByProjectIdAsync(int projectId, bool includeInactive);
    Task<TaskItem?> GetByNameAndCategoryAsync(string name, TaskCategory category, int? projectId);
    Task AddAsync(TaskItem taskItem);
    Task UpdateAsync(TaskItem taskItem);
}
