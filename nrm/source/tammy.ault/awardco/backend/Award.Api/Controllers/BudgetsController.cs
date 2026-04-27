using Award.Api.DTOs.Employees;
using Award.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Award.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "HRAdmin")]
public class BudgetsController : ControllerBase
{
    private readonly IBudgetService _budgetService;

    public BudgetsController(IBudgetService budgetService)
    {
        _budgetService = budgetService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<BudgetDto>>> GetBudgets()
    {
        var budgets = await _budgetService.GetBudgetsAsync();
        return Ok(budgets);
    }

    [HttpGet("{costCenter}")]
    [Authorize(Policy = "Manager")]
    public async Task<ActionResult<BudgetDetailDto>> GetBudget(string costCenter)
    {
        var budget = await _budgetService.GetBudgetByCostCenterAsync(costCenter);
        if (budget is null) return NotFound();
        return Ok(budget);
    }

    [HttpPut("{costCenter}")]
    public async Task<IActionResult> UpdateBudget(string costCenter, [FromBody] BudgetUpdateDto dto)
    {
        var success = await _budgetService.UpdateBudgetAsync(costCenter, dto);
        if (!success) return NotFound();
        return NoContent();
    }

    [HttpGet("summary")]
    public async Task<ActionResult<BudgetSummaryDto>> GetSummary()
    {
        var summary = await _budgetService.GetSummaryAsync();
        return Ok(summary);
    }
}
