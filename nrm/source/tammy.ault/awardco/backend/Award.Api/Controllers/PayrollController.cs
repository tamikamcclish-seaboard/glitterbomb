using Award.Api.DTOs.Employees;
using Award.Api.DTOs.Payroll;
using Award.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Award.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "Payroll")]
public class PayrollController : ControllerBase
{
    private readonly IPayrollExportService _payrollService;

    public PayrollController(IPayrollExportService payrollService)
    {
        _payrollService = payrollService;
    }

    [HttpPost("export")]
    public async Task<ActionResult<PayrollExportListDto>> TriggerExport([FromBody] TriggerExportDto request)
    {
        var result = await _payrollService.TriggerExportAsync(request.TargetSystem);
        return Ok(result);
    }

    [HttpGet("exports")]
    public async Task<ActionResult<PagedResult<PayrollExportListDto>>> GetExports(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 25)
    {
        var result = await _payrollService.GetExportsAsync(page, pageSize);
        return Ok(result);
    }

    [HttpGet("exports/{id:int}")]
    public async Task<ActionResult<PayrollExportDetailDto>> GetExport(int id)
    {
        var result = await _payrollService.GetExportByIdAsync(id);
        if (result is null) return NotFound();
        return Ok(result);
    }

    [HttpGet("exports/{id:int}/download")]
    public async Task<IActionResult> DownloadExport(int id, [FromQuery] string format = "csv")
    {
        var bytes = await _payrollService.DownloadExportAsync(id, format);
        if (bytes is null) return NotFound();

        var contentType = format.ToLower() == "xlsx"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "text/csv";
        var extension = format.ToLower() == "xlsx" ? "xlsx" : "csv";
        return File(bytes, contentType, $"payroll-export-{id}.{extension}");
    }
}
