using StarLog.Api.DTOs.Tasks;
using StarLog.Api.Mappings;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using StarLog.Api.Repositories;

namespace StarLog.Api.Services;

public class TaskItemService : ITaskItemService
{
    private readonly ITaskItemRepository _taskItemRepository;
    private readonly IProjectRepository _projectRepository;

    public TaskItemService(ITaskItemRepository taskItemRepository, IProjectRepository projectRepository)
    {
        _taskItemRepository = taskItemRepository;
        _projectRepository = projectRepository;
    }

    public async Task<List<TaskItemDto>> GetTasksAsync(TaskCategory? category, int? projectId, bool includeInactive)
    {
        List<TaskItem> tasks;

        if (projectId.HasValue)
        {
            tasks = await _taskItemRepository.GetByProjectIdAsync(projectId.Value, includeInactive);
        }
        else if (category.HasValue)
        {
            tasks = await _taskItemRepository.GetByCategoryAsync(category.Value, includeInactive);
        }
        else
        {
            tasks = await _taskItemRepository.GetAllAsync(includeInactive);
        }

        return tasks.Select(t => t.ToDto()).ToList();
    }

    public async Task<TaskItemDto?> GetTaskByIdAsync(int id)
    {
        var task = await _taskItemRepository.GetByIdAsync(id);
        return task?.ToDto();
    }

    public async Task<TaskItemDto> CreateTaskAsync(CreateTaskItemDto dto)
    {
        var category = Enum.Parse<TaskCategory>(dto.Category, ignoreCase: true);

        if (category == TaskCategory.Project)
        {
            var project = await _projectRepository.GetByIdAsync(dto.ProjectId!.Value);
            if (project is null)
                throw new KeyNotFoundException($"Project with ID {dto.ProjectId} not found.");
        }

        var existing = await _taskItemRepository.GetByNameAndCategoryAsync(dto.Name, category, dto.ProjectId);
        if (existing is not null)
            throw new InvalidOperationException($"A task with the name '{dto.Name}' already exists in this category.");

        var taskItem = new TaskItem
        {
            Name = dto.Name,
            Category = category,
            ProjectId = category == TaskCategory.Project ? dto.ProjectId : null
        };

        await _taskItemRepository.AddAsync(taskItem);
        return taskItem.ToDto();
    }

    public async Task<TaskItemDto?> UpdateTaskAsync(int id, UpdateTaskItemDto dto)
    {
        var taskItem = await _taskItemRepository.GetByIdAsync(id);
        if (taskItem is null)
            return null;

        var category = Enum.Parse<TaskCategory>(dto.Category, ignoreCase: true);

        if (category == TaskCategory.Project)
        {
            var project = await _projectRepository.GetByIdAsync(dto.ProjectId!.Value);
            if (project is null)
                throw new KeyNotFoundException($"Project with ID {dto.ProjectId} not found.");
        }

        var existing = await _taskItemRepository.GetByNameAndCategoryAsync(dto.Name, category, dto.ProjectId);
        if (existing is not null && existing.Id != id)
            throw new InvalidOperationException($"A task with the name '{dto.Name}' already exists in this category.");

        taskItem.Name = dto.Name;
        taskItem.Category = category;
        taskItem.ProjectId = category == TaskCategory.Project ? dto.ProjectId : null;

        await _taskItemRepository.UpdateAsync(taskItem);
        return taskItem.ToDto();
    }

    public async Task<TaskItemDto?> ToggleTaskStatusAsync(int id, bool isActive)
    {
        var taskItem = await _taskItemRepository.GetByIdAsync(id);
        if (taskItem is null)
            return null;

        taskItem.IsActive = isActive;
        await _taskItemRepository.UpdateAsync(taskItem);

        return taskItem.ToDto();
    }
}
