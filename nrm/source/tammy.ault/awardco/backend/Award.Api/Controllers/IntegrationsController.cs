using Award.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Award.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "HRAdmin")]
public class IntegrationsController : ControllerBase
{
    private readonly IIntegrationStatusService _statusService;

    public IntegrationsController(IIntegrationStatusService statusService)
    {
        _statusService = statusService;
    }

    [HttpGet("status")]
    public async Task<ActionResult<IntegrationStatusDto>> GetStatus()
    {
        var status = await _statusService.GetStatusAsync();
        return Ok(status);
    }
}
