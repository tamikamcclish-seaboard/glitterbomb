using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StarLog.Api.DTOs.Tasks;
using StarLog.Api.Models.Enums;
using StarLog.Api.Services;

namespace StarLog.Api.Controllers;

[ApiController]
[Route("api/tasks")]
public class TasksController : ControllerBase
{
    private readonly ITaskItemService _taskItemService;

    public TasksController(ITaskItemService taskItemService)
    {
        _taskItemService = taskItemService;
    }

    /// <summary>
    /// Lists tasks. Filterable by category and/or projectId. Returns active tasks by default.
    /// </summary>
    [HttpGet]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> GetTasks(
        [FromQuery] string? category = null,
        [FromQuery] int? projectId = null,
        [FromQuery] bool includeInactive = false)
    {
        TaskCategory? parsedCategory = null;

        if (!string.IsNullOrEmpty(category))
        {
            if (!Enum.TryParse<TaskCategory>(category, ignoreCase: true, out var cat))
                return BadRequest(new { status = 400, title = "Bad Request", detail = $"Invalid category '{category}'." });

            parsedCategory = cat;
        }

        var tasks = await _taskItemService.GetTasksAsync(parsedCategory, projectId, includeInactive);
        return Ok(tasks);
    }

    /// <summary>
    /// Gets a specific task by ID.
    /// </summary>
    [HttpGet("{id:int}")]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> GetTask(int id)
    {
        var task = await _taskItemService.GetTaskByIdAsync(id);
        if (task is null)
            return NotFound(new { status = 404, title = "Not Found", detail = "Task not found." });

        return Ok(task);
    }

    /// <summary>
    /// Creates a new task. Admin only.
    /// </summary>
    [HttpPost]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> CreateTask([FromBody] CreateTaskItemDto dto)
    {
        try
        {
            var task = await _taskItemService.CreateTaskAsync(dto);
            return CreatedAtAction(nameof(GetTask), new { id = task.Id }, task);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { status = 404, title = "Not Found", detail = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { status = 409, title = "Conflict", detail = ex.Message });
        }
    }

    /// <summary>
    /// Updates an existing task. Admin only.
    /// </summary>
    [HttpPut("{id:int}")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> UpdateTask(int id, [FromBody] UpdateTaskItemDto dto)
    {
        try
        {
            var task = await _taskItemService.UpdateTaskAsync(id, dto);
            if (task is null)
                return NotFound(new { status = 404, title = "Not Found", detail = "Task not found." });

            return Ok(task);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { status = 404, title = "Not Found", detail = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { status = 409, title = "Conflict", detail = ex.Message });
        }
    }

    /// <summary>
    /// Deactivates a task. Admin only.
    /// </summary>
    [HttpPatch("{id:int}/deactivate")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> DeactivateTask(int id)
    {
        var task = await _taskItemService.ToggleTaskStatusAsync(id, isActive: false);
        if (task is null)
            return NotFound(new { status = 404, title = "Not Found", detail = "Task not found." });

        return Ok(task);
    }

    /// <summary>
    /// Activates a task. Admin only.
    /// </summary>
    [HttpPatch("{id:int}/activate")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> ActivateTask(int id)
    {
        var task = await _taskItemService.ToggleTaskStatusAsync(id, isActive: true);
        if (task is null)
            return NotFound(new { status = 404, title = "Not Found", detail = "Task not found." });

        return Ok(task);
    }
}
