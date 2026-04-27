using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StarLog.Api.DTOs.Projects;
using StarLog.Api.Services;

namespace StarLog.Api.Controllers;

[ApiController]
[Route("api/projects")]
public class ProjectsController : ControllerBase
{
    private readonly IProjectService _projectService;

    public ProjectsController(IProjectService projectService)
    {
        _projectService = projectService;
    }

    /// <summary>
    /// Lists projects. Returns active projects by default; pass ?includeInactive=true for all.
    /// </summary>
    [HttpGet]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> GetProjects([FromQuery] bool includeInactive = false)
    {
        var projects = await _projectService.GetProjectsAsync(includeInactive);
        return Ok(projects);
    }

    /// <summary>
    /// Gets a specific project by ID.
    /// </summary>
    [HttpGet("{id:int}")]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> GetProject(int id)
    {
        var project = await _projectService.GetProjectByIdAsync(id);
        if (project is null)
            return NotFound(new { status = 404, title = "Not Found", detail = "Project not found." });

        return Ok(project);
    }

    /// <summary>
    /// Creates a new project. Admin only.
    /// </summary>
    [HttpPost]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> CreateProject([FromBody] CreateProjectDto dto)
    {
        try
        {
            var project = await _projectService.CreateProjectAsync(dto);
            return CreatedAtAction(nameof(GetProject), new { id = project.Id }, project);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { status = 409, title = "Conflict", detail = ex.Message });
        }
    }

    /// <summary>
    /// Updates an existing project. Admin only.
    /// </summary>
    [HttpPut("{id:int}")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> UpdateProject(int id, [FromBody] UpdateProjectDto dto)
    {
        try
        {
            var project = await _projectService.UpdateProjectAsync(id, dto);
            if (project is null)
                return NotFound(new { status = 404, title = "Not Found", detail = "Project not found." });

            return Ok(project);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { status = 409, title = "Conflict", detail = ex.Message });
        }
    }

    /// <summary>
    /// Deactivates a project. Admin only.
    /// </summary>
    [HttpPatch("{id:int}/deactivate")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> DeactivateProject(int id)
    {
        var project = await _projectService.DeactivateProjectAsync(id);
        if (project is null)
            return NotFound(new { status = 404, title = "Not Found", detail = "Project not found." });

        return Ok(project);
    }

    /// <summary>
    /// Activates a project. Admin only.
    /// </summary>
    [HttpPatch("{id:int}/activate")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> ActivateProject(int id)
    {
        var project = await _projectService.ActivateProjectAsync(id);
        if (project is null)
            return NotFound(new { status = 404, title = "Not Found", detail = "Project not found." });

        return Ok(project);
    }
}
