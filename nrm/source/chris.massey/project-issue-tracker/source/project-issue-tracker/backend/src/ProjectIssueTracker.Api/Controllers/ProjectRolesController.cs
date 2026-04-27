using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Services;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/project-roles")]
[Authorize]
public class ProjectRolesController : ControllerBase
{
    private readonly ProjectRoleService _service;

    public ProjectRolesController(ProjectRoleService service)
    {
        _service = service;
    }

    /// <summary>GET /api/project-roles â€” returns all project roles.</summary>
    [HttpGet]
    public async Task<IActionResult> GetProjectRoles([FromQuery] bool activeOnly = false)
    {
        var result = await _service.GetProjectRolesAsync(activeOnly);
        return Ok(result);
    }

    /// <summary>POST /api/project-roles â€” creates a new project role (Admin only).</summary>
    [HttpPost]
    public async Task<IActionResult> CreateProjectRole([FromBody] CreateProjectRoleRequest request)
    {
        var result = await _service.CreateProjectRoleAsync(request);
        return CreatedAtAction(nameof(GetProjectRoleById), new { id = result.Id }, result);
    }

    /// <summary>GET /api/project-roles/{id} â€” returns a project role by ID.</summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetProjectRoleById(int id)
    {
        var result = await _service.GetProjectRoleByIdAsync(id);
        return Ok(result);
    }

    /// <summary>PUT /api/project-roles/{id} â€” updates a project role (Admin only).</summary>
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateProjectRole(int id, [FromBody] UpdateProjectRoleRequest request)
    {
        var result = await _service.UpdateProjectRoleAsync(id, request);
        return Ok(result);
    }

    /// <summary>PATCH /api/project-roles/{id}/status â€” updates project role active status (Admin only).</summary>
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> PatchProjectRoleStatus(int id, [FromBody] PatchProjectRoleStatusRequest request)
    {
        var result = await _service.PatchProjectRoleStatusAsync(id, request.IsActive);
        return Ok(result);
    }
    /// <summary>DELETE /api/project-roles/{id} — deletes a project role (Admin only).</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteProjectRole(int id)
    {
        await _service.DeleteProjectRoleAsync(id);
        return NoContent();
    }

}