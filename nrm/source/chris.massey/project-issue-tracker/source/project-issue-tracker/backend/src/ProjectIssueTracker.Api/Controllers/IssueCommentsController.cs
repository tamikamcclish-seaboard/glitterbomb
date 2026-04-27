using Ganss.Xss;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Services;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/projects/{projectId:int}/issues/{issueId:int}/comments")]
[Authorize]
public class IssueCommentsController : ControllerBase
{
    private static readonly HtmlSanitizer _sanitizer = new();

    private readonly CommentService _service;

    public IssueCommentsController(CommentService service)
    {
        _service = service;
    }

    /// <summary>GET /api/projects/{projectId}/issues/{issueId}/comments — returns all comments for an issue.</summary>
    [HttpGet]
    public async Task<IActionResult> GetComments(int projectId, int issueId)
    {
        var result = await _service.GetCommentsAsync(issueId);
        return Ok(result);
    }

    /// <summary>POST /api/projects/{projectId}/issues/{issueId}/comments — adds a comment.</summary>
    [HttpPost]
    public async Task<IActionResult> AddComment(
        int projectId,
        int issueId,
        [FromBody] AddCommentRequest request)
    {
        var safeBody = _sanitizer.Sanitize(request.Body ?? string.Empty);
        var result = await _service.AddCommentAsync(issueId, request with { Body = safeBody });
        return StatusCode(StatusCodes.Status201Created, result);
    }
}