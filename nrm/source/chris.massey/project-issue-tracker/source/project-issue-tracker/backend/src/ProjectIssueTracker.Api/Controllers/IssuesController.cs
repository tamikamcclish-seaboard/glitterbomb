using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Services;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/projects/{projectId:int}/issues")]
[Authorize]
public class IssuesController : ControllerBase
{
    private readonly IssueService _service;

    public IssuesController(IssueService service)
    {
        _service = service;
    }

    /// <summary>GET /api/projects/{projectId}/issues — returns issues for a project with optional filters.</summary>
    [HttpGet]
    public async Task<IActionResult> GetIssues(
        int projectId,
        [FromQuery] string? status,
        [FromQuery] string? severity,
        [FromQuery] string? priority,
        [FromQuery] string? category,
        [FromQuery] int? milestoneId,
        [FromQuery] string? assigneeUpn,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] string? search)
    {
        var filter = new IssueFilter
        {
            Status = status,
            Severity = severity,
            Priority = priority,
            Category = category,
            MilestoneId = milestoneId,
            AssigneeUpn = assigneeUpn,
            From = from,
            To = to,
            Search = search
        };

        var result = await _service.GetIssuesAsync(projectId, filter);
        return Ok(result);
    }

    /// <summary>POST /api/projects/{projectId}/issues — creates a new issue.</summary>
    [HttpPost]
    public async Task<IActionResult> CreateIssue(int projectId, [FromBody] CreateIssueRequest request)
    {
        try
        {
            var result = await _service.CreateIssueAsync(projectId, request);
            return CreatedAtAction(nameof(GetIssueById), new { projectId, issueId = result.Id }, result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>GET /api/projects/{projectId}/issues/{issueId} — returns an issue by ID.</summary>
    [HttpGet("{issueId:int}")]
    public async Task<IActionResult> GetIssueById(int projectId, int issueId)
    {
        var result = await _service.GetIssueByIdAsync(issueId);
        return Ok(result);
    }

    /// <summary>GET /api/projects/{projectId}/issues/number/{issueNumber} — returns an issue by issue number.</summary>
    [HttpGet("number/{issueNumber:int}")]
    public async Task<IActionResult> GetIssueByNumber(int projectId, int issueNumber)
    {
        var result = await _service.GetIssueByNumberAsync(projectId, issueNumber);
        return Ok(result);
    }

    /// <summary>PUT /api/projects/{projectId}/issues/{issueId} — updates an issue.</summary>
    [HttpPut("{issueId:int}")]
    public async Task<IActionResult> UpdateIssue(int projectId, int issueId, [FromBody] UpdateIssueRequest request)
    {
        try
        {
            var result = await _service.UpdateIssueAsync(issueId, request);
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>PATCH /api/projects/{projectId}/issues/{issueId}/status — patches issue status only.</summary>
    [HttpPatch("{issueId:int}/status")]
    public async Task<IActionResult> PatchIssueStatus(
        int projectId, int issueId, [FromBody] PatchIssueStatusRequest request)
    {
        try
        {
            var result = await _service.PatchIssueStatusAsync(issueId, request);
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }
}
