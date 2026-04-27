using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Services;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/projects/{projectId:int}/members")]
[Authorize]
public class MembersController : ControllerBase
{
    private readonly MemberService _service;

    public MembersController(MemberService service)
    {
        _service = service;
    }

    /// <summary>GET /api/projects/{projectId}/members — returns members of a project.</summary>
    [HttpGet]
    public async Task<IActionResult> GetMembers(int projectId, [FromQuery] bool activeOnly = true)
    {
        try
        {
            var result = await _service.GetMembersAsync(projectId, activeOnly);
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, new { error = ex.Message });
        }
    }

    /// <summary>POST /api/projects/{projectId}/members — adds a member to a project.</summary>
    [HttpPost]
    public async Task<IActionResult> AddMember(int projectId, [FromBody] AddMemberRequest request)
    {
        try
        {
            var result = await _service.AddMemberAsync(projectId, request);
            return CreatedAtAction(nameof(GetMembers), new { projectId }, result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, new { error = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>PUT /api/projects/{projectId}/members/{memberId} — updates a member's role.</summary>
    [HttpPut("{memberId:int}")]
    public async Task<IActionResult> UpdateMember(int projectId, int memberId, [FromBody] UpdateMemberRequest request)
    {
        try
        {
            var result = await _service.UpdateMemberAsync(projectId, memberId, request);
            return Ok(result);
        }
        catch (EntityNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, new { error = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>DELETE /api/projects/{projectId}/members/{memberId} — soft-deletes a member (IsActive=false).</summary>
    [HttpDelete("{memberId:int}")]
    public async Task<IActionResult> RemoveMember(int projectId, int memberId)
    {
        try
        {
            await _service.RemoveMemberAsync(projectId, memberId);
            return NoContent();
        }
        catch (EntityNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, new { error = ex.Message });
        }
    }
}
