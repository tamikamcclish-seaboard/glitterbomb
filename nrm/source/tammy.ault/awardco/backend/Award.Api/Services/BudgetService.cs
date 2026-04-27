using Award.Api.Data;
using Award.Api.DTOs.Employees;
using Award.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Award.Api.Services;

public interface IBudgetService
{
    Task<IReadOnlyList<BudgetDto>> GetBudgetsAsync();
    Task<BudgetDetailDto?> GetBudgetByCostCenterAsync(string costCenter);
    Task<bool> UpdateBudgetAsync(string costCenter, BudgetUpdateDto dto);
    Task<BudgetSummaryDto> GetSummaryAsync();
}

public record BudgetDto(
    int Id,
    string CostCenter,
    int FiscalYear,
    decimal AnnualBudget,
    decimal SpentToDate,
    decimal RemainingBudget,
    decimal UtilizationPercent,
    bool IsActive
);

public record BudgetDetailDto(
    int Id,
    string CostCenter,
    int FiscalYear,
    decimal AnnualBudget,
    decimal SpentToDate,
    decimal RemainingBudget,
    decimal UtilizationPercent,
    bool IsActive,
    IReadOnlyList<BudgetTransactionDto> RecentTransactions
);

public record BudgetTransactionDto(
    int Id,
    string EmployeeName,
    decimal Amount,
    string GiftType,
    DateTime Date
);

public record BudgetUpdateDto
{
    public decimal AnnualBudget { get; init; }
}

public record BudgetSummaryDto(
    decimal TotalBudget,
    decimal TotalSpent,
    decimal TotalRemaining,
    decimal OverallUtilization,
    IReadOnlyList<BudgetDto> Budgets
);

public class BudgetService : IBudgetService
{
    private readonly AwardDbContext _db;

    public BudgetService(AwardDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<BudgetDto>> GetBudgetsAsync()
    {
        return await _db.BudgetAllocations
            .Where(b => b.IsActive)
            .OrderBy(b => b.CostCenter)
            .Select(b => new BudgetDto(
                b.Id, b.CostCenter, b.FiscalYear, b.AnnualBudget,
                b.SpentToDate, b.AnnualBudget - b.SpentToDate,
                b.AnnualBudget > 0 ? Math.Round(b.SpentToDate / b.AnnualBudget * 100, 1) : 0,
                b.IsActive
            ))
            .ToListAsync();
    }

    public async Task<BudgetDetailDto?> GetBudgetByCostCenterAsync(string costCenter)
    {
        var budget = await _db.BudgetAllocations
            .FirstOrDefaultAsync(b => b.CostCenter == costCenter && b.IsActive);

        if (budget == null) return null;

        var transactions = await _db.RewardTransactions
            .Where(r => r.CostCenter == costCenter && r.Status != RewardStatus.Pending)
            .OrderByDescending(r => r.SelectedAt)
            .Take(20)
            .Select(r => new BudgetTransactionDto(
                r.Id, r.EmployeeName, r.MonetaryAmount,
                r.GiftType.HasValue ? r.GiftType.Value.ToString() : "Pending",
                r.SelectedAt ?? r.CreatedAt
            ))
            .ToListAsync();

        return new BudgetDetailDto(
            budget.Id, budget.CostCenter, budget.FiscalYear,
            budget.AnnualBudget, budget.SpentToDate,
            budget.AnnualBudget - budget.SpentToDate,
            budget.AnnualBudget > 0 ? Math.Round(budget.SpentToDate / budget.AnnualBudget * 100, 1) : 0,
            budget.IsActive, transactions);
    }

    public async Task<bool> UpdateBudgetAsync(string costCenter, BudgetUpdateDto dto)
    {
        var budget = await _db.BudgetAllocations
            .FirstOrDefaultAsync(b => b.CostCenter == costCenter && b.IsActive);

        if (budget == null) return false;

        budget.AnnualBudget = dto.AnnualBudget;
        budget.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<BudgetSummaryDto> GetSummaryAsync()
    {
        var budgets = await GetBudgetsAsync();
        var totalBudget = budgets.Sum(b => b.AnnualBudget);
        var totalSpent = budgets.Sum(b => b.SpentToDate);

        return new BudgetSummaryDto(
            totalBudget, totalSpent, totalBudget - totalSpent,
            totalBudget > 0 ? Math.Round(totalSpent / totalBudget * 100, 1) : 0,
            budgets);
    }
}
