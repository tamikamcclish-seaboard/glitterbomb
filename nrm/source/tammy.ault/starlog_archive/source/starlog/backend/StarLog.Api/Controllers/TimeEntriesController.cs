using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StarLog.Api.DTOs.TimeEntries;
using StarLog.Api.Services;

namespace StarLog.Api.Controllers;

[ApiController]
[Route("api/time-entries")]
public class TimeEntriesController : ControllerBase
{
    private readonly ITimeEntryService _timeEntryService;
    private readonly IUserService _userService;

    public TimeEntriesController(ITimeEntryService timeEntryService, IUserService userService)
    {
        _timeEntryService = timeEntryService;
        _userService = userService;
    }

    /// <summary>
    /// Pre-populates time entry lines for the specified week based on prior week or preferences.
    /// </summary>
    [HttpGet("prepopulate")]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> PrepopulateTimeEntry([FromQuery] DateOnly weekStart)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        try
        {
            var result = await _timeEntryService.GetPrepopulateAsync(currentUser.Id, weekStart);
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { status = 400, title = "Bad Request", detail = ex.Message });
        }
    }

    /// <summary>
    /// Gets the current user's time entry for the specified week.
    /// </summary>
    [HttpGet]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> GetTimeEntry([FromQuery] DateOnly weekStart)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        var entry = await _timeEntryService.GetTimeEntryAsync(currentUser.Id, weekStart);
        if (entry is null)
            return NotFound(new { status = 404, title = "Not Found", detail = "No time entry found for the specified week." });

        return Ok(entry);
    }

    /// <summary>
    /// Creates or updates a time entry for the current user (upsert).
    /// </summary>
    [HttpPost]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> UpsertTimeEntry([FromBody] UpsertTimeEntryDto dto)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        try
        {
            var (entry, isNew) = await _timeEntryService.UpsertTimeEntryAsync(currentUser.Id, dto);

            if (isNew)
                return CreatedAtAction(nameof(GetTimeEntry), new { weekStart = entry.WeekStartDate }, entry);

            return Ok(entry);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { status = 400, title = "Bad Request", detail = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, new { status = 403, title = "Forbidden", detail = ex.Message });
        }
    }

    /// <summary>
    /// Submits a Draft time entry for approval.
    /// </summary>
    [HttpPost("{id}/submit")]
    [Authorize(Policy = "RequireResource")]
    public async Task<IActionResult> SubmitTimeEntry(int id)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        try
        {
            var entry = await _timeEntryService.SubmitTimeEntryAsync(currentUser.Id, id);
            return Ok(entry);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { status = 404, title = "Not Found", detail = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { status = 400, title = "Bad Request", detail = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, new { status = 403, title = "Forbidden", detail = ex.Message });
        }
    }

    /// <summary>
    /// Approves a Submitted time entry (manager of direct report or admin only).
    /// </summary>
    [HttpPost("{id}/approve")]
    [Authorize(Policy = "RequireManager")]
    public async Task<IActionResult> ApproveTimeEntry(int id)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        try
        {
            var entry = await _timeEntryService.ApproveTimeEntryAsync(currentUser.Id, id);
            return Ok(entry);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { status = 404, title = "Not Found", detail = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { status = 400, title = "Bad Request", detail = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, new { status = 403, title = "Forbidden", detail = ex.Message });
        }
    }

    /// <summary>
    /// Gets team time entries for the specified week (manager sees direct reports, admin sees all).
    /// </summary>
    [HttpGet("team")]
    [Authorize(Policy = "RequireManager")]
    public async Task<IActionResult> GetTeamTimeEntries([FromQuery] DateOnly weekStart)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        if (weekStart.DayOfWeek != DayOfWeek.Monday)
            return BadRequest(new { status = 400, title = "Bad Request", detail = "weekStart must be a Monday." });

        var entries = await _timeEntryService.GetTeamTimeEntriesAsync(
            currentUser.Id, currentUser.Role, weekStart);
        return Ok(entries);
    }

    /// <summary>
    /// Rejects a Submitted time entry back to Draft (manager of direct report or admin only).
    /// </summary>
    [HttpPost("{id}/reject")]
    [Authorize(Policy = "RequireManager")]
    public async Task<IActionResult> RejectTimeEntry(int id)
    {
        var currentUser = await _userService.GetCurrentUserAsync(User);
        if (currentUser is null)
            return Unauthorized(new { status = 401, title = "Unauthorized", detail = "User not found." });

        try
        {
            var entry = await _timeEntryService.RejectTimeEntryAsync(currentUser.Id, id);
            return Ok(entry);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { status = 404, title = "Not Found", detail = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { status = 400, title = "Bad Request", detail = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, new { status = 403, title = "Forbidden", detail = ex.Message });
        }
    }
}
