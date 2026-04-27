using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Services;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/projects/{projectId:int}/reports")]
[Authorize]
public class ReportsController : ControllerBase
{
    private readonly ReportService _service;

    public ReportsController(ReportService service)
    {
        _service = service;
    }

    /// <summary>GET /api/projects/{projectId}/reports/status — returns a project status report.</summary>
    [HttpGet("status")]
    public async Task<IActionResult> GetStatusReport(int projectId)
    {
        try
        {
            var report = await _service.GetProjectStatusReportAsync(projectId);
            return Ok(report);
        }
        catch (EntityNotFoundException)
        {
            return NotFound();
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
    }
}
