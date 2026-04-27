using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Services;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/projects/{projectId:int}/milestones")]
[Authorize]
public class MilestonesController : ControllerBase
{
    private readonly MilestoneService _service;

    public MilestonesController(MilestoneService service)
    {
        _service = service;
    }

    /// <summary>GET /api/projects/{projectId}/milestones — returns all milestones for a project.</summary>
    [HttpGet]
    public async Task<IActionResult> GetMilestones(int projectId)
    {
        var result = await _service.GetMilestonesAsync(projectId);
        return Ok(result);
    }

    /// <summary>POST /api/projects/{projectId}/milestones — creates a new milestone (Admin only).</summary>
    [HttpPost]
    public async Task<IActionResult> CreateMilestone(int projectId, [FromBody] CreateMilestoneRequest request)
    {
        var result = await _service.CreateMilestoneAsync(projectId, request);
        return CreatedAtAction(nameof(GetMilestoneById), new { projectId, id = result.Id }, result);
    }

    /// <summary>GET /api/projects/{projectId}/milestones/{id} — returns a milestone by ID.</summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetMilestoneById(int projectId, int id)
    {
        var result = await _service.GetMilestoneByIdAsync(id);
        return Ok(result);
    }

    /// <summary>PUT /api/projects/{projectId}/milestones/{id} — updates a milestone (Admin only).</summary>
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateMilestone(int projectId, int id, [FromBody] UpdateMilestoneRequest request)
    {
        var result = await _service.UpdateMilestoneAsync(id, request);
        return Ok(result);
    }

    /// <summary>DELETE /api/projects/{projectId}/milestones/{id} — deletes a milestone (Admin only, no open linked issues).</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteMilestone(int projectId, int id)
    {
        await _service.DeleteMilestoneAsync(id);
        return NoContent();
    }
}
