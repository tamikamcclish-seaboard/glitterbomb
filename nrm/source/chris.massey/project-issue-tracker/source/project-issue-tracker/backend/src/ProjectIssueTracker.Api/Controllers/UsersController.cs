using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.Users;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly IUserSearchService _userSearchService;

    public UsersController(IUserSearchService userSearchService)
    {
        _userSearchService = userSearchService;
    }

    /// <summary>
    /// Search for AD users by name prefix. Minimum 2 characters required.
    /// </summary>
    [HttpGet("search")]
    [AllowAnonymous] // TODO: Remove before production — Auditor (T052) must enforce this. Required for Swagger/dev testing only.
    public async Task<IActionResult> Search([FromQuery] string q, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(q) || q.Length < 2)
            return BadRequest(new { error = "Query must be at least 2 characters." });

        var results = await _userSearchService.SearchAsync(q, cancellationToken);
        return Ok(results);
    }
}
