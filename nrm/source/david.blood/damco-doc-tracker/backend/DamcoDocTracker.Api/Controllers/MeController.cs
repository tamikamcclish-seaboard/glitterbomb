using System.Security.Claims;
using DamcoDocTracker.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DamcoDocTracker.Api.Controllers;

[ApiController]
[Route("api/me")]
[Authorize]
public class MeController : ControllerBase
{
    private readonly IAuthorizationProvider _authProvider;

    public MeController(IAuthorizationProvider authProvider)
    {
        _authProvider = authProvider;
    }

    [HttpGet]
    public IActionResult GetCurrentUser()
    {
        var email = User.FindFirstValue(ClaimTypes.Email)
            ?? User.FindFirstValue("preferred_username")
            ?? "";
        var name = User.FindFirstValue(ClaimTypes.Name)
            ?? User.FindFirstValue("name")
            ?? email;

        var permissions = _authProvider.GetPermissions(email);
        var role = permissions.Contains("create") ? "document-manager" : "team-viewer";

        return Ok(new
        {
            displayName = name,
            email,
            role
        });
    }

    [HttpGet("permissions")]
    public IActionResult GetPermissions()
    {
        var email = User.FindFirstValue(ClaimTypes.Email)
            ?? User.FindFirstValue("preferred_username")
            ?? "";
        var permissions = _authProvider.GetPermissions(email);
        return Ok(new { permissions });
    }
}
