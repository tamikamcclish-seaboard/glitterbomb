using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using WorkCockpit.Api.Auth;
using WorkCockpit.Api.DTOs;
using WorkCockpit.Api.Services;

namespace WorkCockpit.Api.Controllers;

[ApiController]
[Route("api/work-items")]
[Authorize]
public class WorkItemsController : ControllerBase
{
    private readonly WorkItemService _service;

    public WorkItemsController(WorkItemService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? status,
        [FromQuery] string? priority,
        [FromQuery] string? flag,
        [FromQuery] string? search,
        [FromQuery] string? sort)
    {
        var items = await _service.GetAllAsync(status, priority, flag, search, sort, UserId);
        return Ok(items);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var item = await _service.GetByIdAsync(id);
        return item == null ? NotFound() : Ok(item);
    }

    [HttpPost]
    [Authorize(Policy = AuthorizationPolicies.WriteAccess)]
    public async Task<IActionResult> Create([FromBody] CreateWorkItemDto dto)
    {
        var item = await _service.CreateAsync(dto, UserId, DisplayName);
        return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = AuthorizationPolicies.WriteAccess)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateWorkItemDto dto)
    {
        var item = await _service.UpdateAsync(id, dto, UserId, DisplayName);
        return item == null ? NotFound() : Ok(item);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = AuthorizationPolicies.ExecutiveOnly)]
    public async Task<IActionResult> Delete(Guid id)
    {
        var deleted = await _service.SoftDeleteAsync(id, UserId);
        return deleted ? NoContent() : NotFound();
    }

    [HttpPost("{id:guid}/transitions")]
    [Authorize(Policy = AuthorizationPolicies.WriteAccess)]
    public async Task<IActionResult> Transition(Guid id, [FromBody] TransitionDto dto)
    {
        var (result, error) = await _service.TransitionAsync(id, dto, UserId, DisplayName);
        if (result == null && error != null) return BadRequest(new { error });
        return result == null ? NotFound() : Ok(result);
    }

    [HttpPost("{id:guid}/updates")]
    [Authorize(Policy = AuthorizationPolicies.WriteAccess)]
    public async Task<IActionResult> LogUpdate(Guid id, [FromBody] CreateUpdateDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.EntryText) || dto.EntryText.Length < 10)
            return BadRequest(new { error = "Update text must be at least 10 characters." });
        if (dto.EntryText.Length > 2000)
            return BadRequest(new { error = "Update text must not exceed 2000 characters." });

        var entry = await _service.LogUpdateAsync(id, dto, UserId, DisplayName);
        return entry == null ? NotFound() : StatusCode(201, entry);
    }

    [HttpPost("{id:guid}/nudge")]
    [Authorize(Policy = AuthorizationPolicies.ExecutiveOnly)]
    public async Task<IActionResult> Nudge(Guid id, [FromBody] NudgeDto dto)
    {
        var entry = await _service.NudgeAsync(id, dto, UserId, DisplayName);
        return entry == null ? NotFound() : Ok(entry);
    }

    // Block PUT/DELETE on update log entries — FR-22 immutability
    [HttpPut("{id:guid}/updates/{entryId:guid}")]
    public IActionResult UpdateLogEntryPut() => StatusCode(405);

    [HttpDelete("{id:guid}/updates/{entryId:guid}")]
    public IActionResult UpdateLogEntryDelete() => StatusCode(405);

    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "unknown";
    private string DisplayName => User.FindFirstValue(ClaimTypes.Name) ?? "Unknown User";
}
