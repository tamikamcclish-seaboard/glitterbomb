using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Services;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/projects/{projectId:int}/issues/{issueId:int}/links")]
[Authorize]
public class IssueLinksController : ControllerBase
{
    private readonly IssueLinkService _service;

    public IssueLinksController(IssueLinkService service)
    {
        _service = service;
    }

    /// <summary>GET /api/projects/{projectId}/issues/{issueId}/links — returns all links for an issue.</summary>
    [HttpGet]
    public async Task<IActionResult> GetLinks(int projectId, int issueId)
    {
        var result = await _service.GetLinksAsync(issueId);
        return Ok(result);
    }

    /// <summary>POST /api/projects/{projectId}/issues/{issueId}/links — adds a link.</summary>
    [HttpPost]
    public async Task<IActionResult> AddLink(
        int projectId,
        int issueId,
        [FromBody] AddLinkRequest request)
    {
        try
        {
            var result = await _service.AddLinkAsync(issueId, request);
            return StatusCode(StatusCodes.Status201Created, result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>DELETE /api/projects/{projectId}/issues/{issueId}/links/{linkId} — deletes a link.</summary>
    [HttpDelete("{linkId:int}")]
    public async Task<IActionResult> DeleteLink(int projectId, int issueId, int linkId)
    {
        await _service.DeleteLinkAsync(linkId);
        return NoContent();
    }
}
