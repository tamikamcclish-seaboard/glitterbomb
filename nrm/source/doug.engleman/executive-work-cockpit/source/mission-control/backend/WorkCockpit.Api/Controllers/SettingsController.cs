using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WorkCockpit.Api.Auth;
using WorkCockpit.Api.DTOs;
using WorkCockpit.Api.Services;

namespace WorkCockpit.Api.Controllers;

[ApiController]
[Route("api/settings")]
[Authorize]
public class SettingsController : ControllerBase
{
    private readonly SettingsService _service;
    public SettingsController(SettingsService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> Get() => Ok(await _service.GetAsync());

    [HttpPut]
    [Authorize(Policy = AuthorizationPolicies.ExecutiveOnly)]
    public async Task<IActionResult> Update([FromBody] SettingsDto dto) => Ok(await _service.UpdateAsync(dto));
}
