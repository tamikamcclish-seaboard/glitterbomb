using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StarLog.Api.Services;

namespace StarLog.Api.Controllers;

[ApiController]
[Route("api/dashboard")]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;
    private readonly IUserService _userService;

    public DashboardController(IDashboardService dashboardService, IUserService userService)
    {
        _dashboardService = dashboardService;
        _userService = userService;
    }

    [HttpGet("personal")]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> GetPersonalDashboard([FromQuery] DateOnly? weekStart)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        var effectiveWeekStart = weekStart ?? GetCurrentWeekMonday();
        var result = await _dashboardService.GetPersonalDashboardAsync(currentUser.Id, effectiveWeekStart);
        return Ok(result);
    }

    [HttpGet("team")]
    [Authorize(Policy = "RequireManager")]
    public async Task<IActionResult> GetTeamDashboard([FromQuery] DateOnly? weekStart)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        var effectiveWeekStart = weekStart ?? GetCurrentWeekMonday();
        var result = await _dashboardService.GetTeamDashboardAsync(currentUser.Id, currentUser.Role, effectiveWeekStart);
        return Ok(result);
    }

    private static DateOnly GetCurrentWeekMonday()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var daysSinceMonday = ((int)today.DayOfWeek + 6) % 7;
        return today.AddDays(-daysSinceMonday);
    }
}
