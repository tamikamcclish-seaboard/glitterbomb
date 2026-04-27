using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StarLog.Api.Services;

namespace StarLog.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IUserService _userService;

    public AuthController(IUserService userService)
    {
        _userService = userService;
    }

    /// <summary>
    /// Returns the current authenticated user's profile with permissions.
    /// </summary>
    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> GetCurrentUser()
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return NotFound(new { status = 404, title = "Not Found", detail = "User not found in system." });

        return Ok(currentUser);
    }
}
