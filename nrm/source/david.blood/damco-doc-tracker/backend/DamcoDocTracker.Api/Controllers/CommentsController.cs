using System.Security.Claims;
using DamcoDocTracker.Api.Dtos;
using DamcoDocTracker.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DamcoDocTracker.Api.Controllers;

[ApiController]
[Route("api/documents/{documentId:int}/comments")]
[Authorize]
public class CommentsController : ControllerBase
{
    private readonly ICommentService _commentService;

    public CommentsController(ICommentService commentService)
    {
        _commentService = commentService;
    }

    [HttpPost]
    public async Task<IActionResult> Create(int documentId, [FromBody] CreateCommentDto dto)
    {
        var email = User.FindFirstValue(ClaimTypes.Email)
            ?? User.FindFirstValue("preferred_username")
            ?? "";
        var name = User.FindFirstValue(ClaimTypes.Name)
            ?? User.FindFirstValue("name")
            ?? email;

        try
        {
            var comment = await _commentService.CreateAsync(documentId, dto, email, name);
            return StatusCode(201, comment);
        }
        catch (ValidationException ex)
        {
            return BadRequest(new { error = "Validation failed", details = new[] { ex.Message } });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
    }
}
