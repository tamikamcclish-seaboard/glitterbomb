using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Services;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/projects")]
[Authorize]
public class ProjectsController : ControllerBase
{
    private readonly ProjectService _service;

    public ProjectsController(ProjectService service)
    {
        _service = service;
    }

    /// <summary>GET /api/projects — returns all projects visible to the current user.</summary>
    [HttpGet]
    public async Task<IActionResult> GetProjects()
    {
        var result = await _service.GetProjectsAsync();
        return Ok(result);
    }

    /// <summary>POST /api/projects — creates a new project (Admin only).</summary>
    [HttpPost]
    public async Task<IActionResult> CreateProject([FromBody] CreateProjectRequest request)
    {
        try
        {
            var result = await _service.CreateProjectAsync(request);
            return CreatedAtAction(nameof(GetProjectById), new { id = result.Id }, result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>GET /api/projects/{id} — returns a project by ID.</summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetProjectById(int id)
    {
        var result = await _service.GetProjectByIdAsync(id);
        return Ok(result);
    }

    /// <summary>PUT /api/projects/{id} — updates a project (project admin only).</summary>
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateProject(int id, [FromBody] UpdateProjectRequest request)
    {
        try
        {
            var result = await _service.UpdateProjectAsync(id, request);
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>PATCH /api/projects/{id}/status — updates project status (project admin only).</summary>
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> PatchProjectStatus(int id, [FromBody] PatchProjectStatusRequest request)
    {
        try
        {
            var result = await _service.PatchProjectStatusAsync(id, request.Status);
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>GET /api/projects/code/{code} — returns a project by project code.</summary>
    [HttpGet("code/{code}")]
    public async Task<IActionResult> GetProjectByCode(string code)
    {
        var result = await _service.GetProjectByCodeAsync(code);
        return Ok(result);
    }
}
