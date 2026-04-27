using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Services;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/teams")]
[Authorize]
public class TeamsController : ControllerBase
{
    private readonly TeamService _service;

    public TeamsController(TeamService service)
    {
        _service = service;
    }

    /// <summary>GET /api/teams â€” returns all teams.</summary>
    [HttpGet]
    public async Task<IActionResult> GetTeams([FromQuery] bool activeOnly = false)
    {
        var result = await _service.GetTeamsAsync(activeOnly);
        return Ok(result);
    }

    /// <summary>POST /api/teams â€” creates a new team (Admin only).</summary>
    [HttpPost]
    public async Task<IActionResult> CreateTeam([FromBody] CreateTeamRequest request)
    {
        var result = await _service.CreateTeamAsync(request);
        return CreatedAtAction(nameof(GetTeamById), new { id = result.Id }, result);
    }

    /// <summary>GET /api/teams/{id} â€” returns a team by ID.</summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetTeamById(int id)
    {
        var result = await _service.GetTeamByIdAsync(id);
        return Ok(result);
    }

    /// <summary>PUT /api/teams/{id} â€” updates a team (Admin only).</summary>
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateTeam(int id, [FromBody] UpdateTeamRequest request)
    {
        var result = await _service.UpdateTeamAsync(id, request);
        return Ok(result);
    }

    /// <summary>PATCH /api/teams/{id}/status â€” updates team active status (Admin only).</summary>
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> PatchTeamStatus(int id, [FromBody] PatchTeamStatusRequest request)
    {
        var result = await _service.PatchTeamStatusAsync(id, request.IsActive);
        return Ok(result);
    }
    /// <summary>DELETE /api/teams/{id} — deletes a team (Admin only).</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteTeam(int id)
    {
        await _service.DeleteTeamAsync(id);
        return NoContent();
    }

}