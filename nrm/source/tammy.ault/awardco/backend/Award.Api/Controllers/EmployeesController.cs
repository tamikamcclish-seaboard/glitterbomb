using Award.Api.DTOs.Employees;
using Award.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Award.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "HRAdmin")]
public class EmployeesController : ControllerBase
{
    private readonly IEmployeeService _employeeService;
    private readonly IAdpSyncService _adpSyncService;

    public EmployeesController(IEmployeeService employeeService, IAdpSyncService adpSyncService)
    {
        _employeeService = employeeService;
        _adpSyncService = adpSyncService;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<EmployeeListDto>>> GetEmployees(
        [FromQuery] EmployeeFilterDto filter)
    {
        var result = await _employeeService.GetEmployeesAsync(filter);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<EmployeeDetailDto>> GetEmployee(int id)
    {
        var employee = await _employeeService.GetEmployeeByIdAsync(id);
        if (employee is null)
            return NotFound();

        return Ok(employee);
    }

    [HttpGet("sync/status")]
    public async Task<ActionResult<SyncStatusDto>> GetSyncStatus()
    {
        var status = await _employeeService.GetSyncStatusAsync();
        return Ok(status);
    }

    [HttpPost("sync")]
    public async Task<ActionResult<SyncResultDto>> TriggerSync()
    {
        var result = await _adpSyncService.SyncEmployeesAsync();
        return Ok(result);
    }
}
