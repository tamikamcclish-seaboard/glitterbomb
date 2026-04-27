using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StarLog.Api.DTOs.Users;
using StarLog.Api.Services;

namespace StarLog.Api.Controllers;

[ApiController]
[Route("api/users")]
public class UsersController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly IAdSyncService _adSyncService;

    public UsersController(IUserService userService, IAdSyncService adSyncService)
    {
        _userService = userService;
        _adSyncService = adSyncService;
    }

    /// <summary>
    /// Lists users. Admin: all users. Manager: direct reports. Resource: self only.
    /// </summary>
    [HttpGet]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _userService.GetUsersAsync(User);
        return Ok(users);
    }

    /// <summary>
    /// Gets a specific user by ID. Admin: any user. Manager: direct reports. Resource: self only.
    /// </summary>
    [HttpGet("{id:int}")]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> GetUser(int id)
    {
        var user = await _userService.GetUserByIdAsync(id, User);
        if (user is null)
            return NotFound(new { status = 404, title = "Not Found", detail = "User not found." });

        return Ok(user);
    }

    /// <summary>
    /// Updates a user's role. Admin only. Cannot change own role.
    /// </summary>
    [HttpPut("{id:int}/role")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> UpdateUserRole(int id, [FromBody] UpdateUserRoleDto dto)
    {
        var result = await _userService.UpdateUserRoleAsync(id, dto, User);
        if (result is null)
            return NotFound(new { status = 404, title = "Not Found", detail = "User not found or cannot change own role." });

        return Ok(result);
    }

    /// <summary>
    /// Updates a user's manager assignment. Admin only. Manager must exist and be active.
    /// </summary>
    [HttpPut("{id:int}/manager")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> UpdateUserManager(int id, [FromBody] UpdateUserManagerDto dto)
    {
        var result = await _userService.UpdateUserManagerAsync(id, dto);
        if (result is null)
            return NotFound(new { status = 404, title = "Not Found", detail = "User or manager not found." });

        return Ok(result);
    }

    /// <summary>
    /// Syncs users from Microsoft Entra ID (Azure AD) via Graph API. Admin only.
    /// Idempotent — running multiple times produces the same result.
    /// </summary>
    [HttpPost("sync")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> SyncUsersFromAd()
    {
        var result = await _adSyncService.SyncUsersFromAdAsync();
        return Ok(result);
    }
}
