using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.Session;
using ProjectIssueTracker.Infrastructure.Session;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/session")]
[Authorize]
public class SessionController : ControllerBase
{
    private readonly ISessionContext _sessionContext;
    private readonly SessionService _sessionService;

    public SessionController(ISessionContext sessionContext, SessionService sessionService)
    {
        _sessionContext = sessionContext;
        _sessionService = sessionService;
    }

    /// <summary>GET /api/session/roles — returns eligible roles for the current user.</summary>
    [HttpGet("roles")]
    public IActionResult GetRoles()
    {
        return Ok(new RolesResponse(_sessionContext.EligibleRoles));
    }

    /// <summary>POST /api/session/role — sets the active role for the current session.</summary>
    [HttpPost("role")]
    public async Task<IActionResult> SetRole([FromBody] SetRoleRequest request)
    {
        try
        {
            await _sessionService.SetActiveRoleAsync(request.Role);
            return Ok(new { role = request.Role });
        }
        catch (UnauthorizedAccessException)
        {
            return StatusCode(403, new { error = "Role not eligible" });
        }
    }

    /// <summary>GET /api/session/me — returns current user info.</summary>
    [HttpGet("me")]
    public IActionResult GetMe()
    {
        return Ok(new MeResponse(
            _sessionContext.UserUpn,
            _sessionContext.DisplayName,
            _sessionContext.ActiveRole));
    }

    private record RolesResponse(IReadOnlyList<string> Roles);
    public record SetRoleRequest(string Role);
    private record MeResponse(string Upn, string? DisplayName, string ActiveRole);
}
