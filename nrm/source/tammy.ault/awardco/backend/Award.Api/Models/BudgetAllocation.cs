namespace Award.Api.Models;

public class BudgetAllocation
{
    public int Id { get; set; }
    public string CostCenter { get; set; } = string.Empty;
    public int FiscalYear { get; set; }
    public decimal AnnualBudget { get; set; }
    public decimal SpentToDate { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public decimal RemainingBudget => AnnualBudget - SpentToDate;
    public decimal UtilizationPercent => AnnualBudget > 0 ? (SpentToDate / AnnualBudget) * 100 : 0;
}
