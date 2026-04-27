using DamcoDocTracker.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DamcoDocTracker.Api.Controllers;

[ApiController]
[Route("api/notifications")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly IReportService _reportService;

    public NotificationsController(IReportService reportService)
    {
        _reportService = reportService;
    }

    [HttpGet("aging")]
    public async Task<IActionResult> GetAging()
    {
        var notifications = await _reportService.GetAgingNotificationsAsync();
        return Ok(notifications);
    }
}
