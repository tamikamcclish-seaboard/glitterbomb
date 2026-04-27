using Award.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Award.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "HRAdmin")]
public class ConfigController : ControllerBase
{
    private readonly IConfigService _configService;

    public ConfigController(IConfigService configService)
    {
        _configService = configService;
    }

    [HttpGet("recognition-rules")]
    public async Task<ActionResult<IReadOnlyList<RecognitionRuleDto>>> GetRules()
    {
        var rules = await _configService.GetRecognitionRulesAsync();
        return Ok(rules);
    }

    [HttpPut("recognition-rules/{eventType}")]
    public async Task<ActionResult<RecognitionRuleDto>> UpdateRule(string eventType, [FromBody] RecognitionRuleUpdateDto dto)
    {
        var result = await _configService.UpdateRecognitionRuleAsync(eventType, dto);
        if (result is null) return NotFound();
        return Ok(result);
    }

    [HttpGet("settings")]
    public async Task<ActionResult<IReadOnlyList<SystemSettingDto>>> GetSettings()
    {
        var settings = await _configService.GetSettingsAsync();
        return Ok(settings);
    }

    [HttpPut("settings")]
    public async Task<IActionResult> UpdateSettings([FromBody] IReadOnlyList<SystemSettingUpdateDto> settings)
    {
        await _configService.UpdateSettingsAsync(settings);
        return NoContent();
    }
}
