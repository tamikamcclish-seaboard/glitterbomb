using Microsoft.AspNetCore.Mvc;

namespace Award.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() => Ok(new
    {
        status = "Healthy",
        timestamp = DateTime.UtcNow,
        version = typeof(HealthController).Assembly.GetName().Version?.ToString() ?? "1.0.0"
    });
}
