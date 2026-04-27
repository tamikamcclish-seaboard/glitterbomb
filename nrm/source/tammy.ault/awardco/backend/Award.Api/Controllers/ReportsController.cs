using Award.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Award.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "HRAdmin")]
public class ReportsController : ControllerBase
{
    private readonly IReportService _reportService;

    public ReportsController(IReportService reportService)
    {
        _reportService = reportService;
    }

    [HttpGet("operational")]
    public async Task<ActionResult<OperationalReportDto>> GetOperational([FromQuery] ReportFilterDto filter)
    {
        var report = await _reportService.GetOperationalReportAsync(filter);
        return Ok(report);
    }

    [HttpGet("financial")]
    [Authorize(Policy = "Payroll")]
    public async Task<ActionResult<FinancialReportDto>> GetFinancial([FromQuery] ReportFilterDto filter)
    {
        var report = await _reportService.GetFinancialReportAsync(filter);
        return Ok(report);
    }

    [HttpGet("compliance")]
    [Authorize(Policy = "Payroll")]
    public async Task<ActionResult<ComplianceReportDto>> GetCompliance([FromQuery] ReportFilterDto filter)
    {
        var report = await _reportService.GetComplianceReportAsync(filter);
        return Ok(report);
    }

    [HttpGet("metrics")]
    public async Task<ActionResult<MetricsDto>> GetMetrics()
    {
        var metrics = await _reportService.GetMetricsAsync();
        return Ok(metrics);
    }

    [HttpGet("export")]
    [Authorize(Policy = "Payroll")]
    public async Task<IActionResult> ExportReport(
        [FromQuery] string type = "compliance",
        [FromQuery] string format = "csv",
        [FromQuery] ReportFilterDto? filter = null)
    {
        var bytes = await _reportService.ExportReportAsync(type, format, filter ?? new ReportFilterDto());
        var contentType = format.ToLower() == "xlsx"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "text/csv";
        var ext = format.ToLower() == "xlsx" ? "xlsx" : "csv";
        return File(bytes, contentType, $"report-{type}-{DateTime.UtcNow:yyyyMMdd}.{ext}");
    }
}
