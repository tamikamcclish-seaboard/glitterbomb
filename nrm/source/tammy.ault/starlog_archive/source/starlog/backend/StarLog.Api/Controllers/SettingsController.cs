using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StarLog.Api.DTOs.Settings;
using StarLog.Api.Services;

namespace StarLog.Api.Controllers;

[ApiController]
[Route("api/settings")]
[Authorize(Policy = "RequireAdmin")]
public class SettingsController : ControllerBase
{
    private readonly ISettingsService _settingsService;

    public SettingsController(ISettingsService settingsService)
    {
        _settingsService = settingsService;
    }

    /// <summary>
    /// Gets system settings (standard work week hours, threshold, data retention).
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetSystemSettings()
    {
        var settings = await _settingsService.GetSystemSettingsAsync();
        return Ok(settings);
    }

    /// <summary>
    /// Updates system settings. Admin only.
    /// </summary>
    [HttpPut]
    public async Task<IActionResult> UpdateSystemSettings([FromBody] UpdateSystemSettingsDto dto)
    {
        var settings = await _settingsService.UpdateSystemSettingsAsync(dto);
        return Ok(settings);
    }

    /// <summary>
    /// Gets email reminder configuration.
    /// </summary>
    [HttpGet("email")]
    public async Task<IActionResult> GetEmailSettings()
    {
        var settings = await _settingsService.GetEmailSettingsAsync();
        return Ok(settings);
    }

    /// <summary>
    /// Updates email reminder configuration. Admin only.
    /// </summary>
    [HttpPut("email")]
    public async Task<IActionResult> UpdateEmailSettings([FromBody] UpdateEmailSettingsDto dto)
    {
        var settings = await _settingsService.UpdateEmailSettingsAsync(dto);
        return Ok(settings);
    }
}
