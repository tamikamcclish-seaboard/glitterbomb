using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;

namespace FreightRateAnalysis.Services;

/// <summary>
/// Computes ACC rate ($/lb) with interval selection, σ-filtering,
/// and LUM allocation (SPEC F19–F22, F-LUM1–F-LUM5).
/// </summary>
public class AccService
{
    private readonly IAccessorialRepository _accRepo;
    private readonly ILumperRepository      _lumperRepo;
    private readonly ICustomerRepository    _customerRepo;

    public AccService(
        IAccessorialRepository accRepo,
        ILumperRepository lumperRepo,
        ICustomerRepository customerRepo)
    {
        _accRepo      = accRepo;
        _lumperRepo   = lumperRepo;
        _customerRepo = customerRepo;
    }

    /// <summary>
    /// Returns ACC rate in $/lb for the customer.
    /// Iterates history intervals from shortest to longest,
    /// picks the first interval with qualifying D/U charge data,
    /// applies σ-filtering, then adds LUM contribution.
    /// Falls back to the full data window if no interval qualifies.
    /// Returns 0 when there are no charges at all.
    /// </summary>
    public async Task<double> ComputeAsync(
        string customerNumber,
        int[]  historyIntervalWeeks,
        DateTime customerDataWindowStart,
        double stdDevLimitCustomerHistory)
    {
        foreach (var intervalWeeks in historyIntervalWeeks.OrderBy(x => x))
        {
            var intervalStart = DateTime.UtcNow.AddDays(-intervalWeeks * 7);
            var since = intervalStart < customerDataWindowStart
                ? customerDataWindowStart
                : intervalStart;

            var charges   = (await _accRepo.GetByCustomerAsync(customerNumber, since)).ToList();
            var duCharges = charges.Where(c => c.ChargeType is "Detention" or "Unloading").ToList();

            if (duCharges.Count == 0) continue;

            // σ-filter on charge amounts (F22)
            var amounts = duCharges.Select(c => c.Amount).ToList();
            var mean    = amounts.Average();
            var stdDev  = Math.Sqrt(amounts.Select(a => Math.Pow(a - mean, 2)).Average());
            var filtered = duCharges
                .Where(c => Math.Abs(c.Amount - mean) <= stdDevLimitCustomerHistory * stdDev)
                .ToList();

            if (filtered.Count == 0) continue;

            var totalCharges = filtered.Sum(c => c.Amount);
            var totalWeight  = filtered.Sum(c => c.Weight);
            var lumRate      = await GetLumRateAsync(customerNumber, since);

            return totalWeight > 0 ? (totalCharges / totalWeight) + lumRate : lumRate;
        }

        // "All" interval fallback (F22)
        var allCharges = (await _accRepo.GetByCustomerAsync(customerNumber, customerDataWindowStart)).ToList();
        var allDu      = allCharges.Where(c => c.ChargeType is "Detention" or "Unloading").ToList();
        var lumRateAll = await GetLumRateAsync(customerNumber, customerDataWindowStart);

        if (allDu.Count == 0) return lumRateAll;

        var allWeight = allDu.Sum(c => c.Weight);
        return allWeight > 0
            ? (allDu.Sum(c => c.Amount) / allWeight) + lumRateAll
            : lumRateAll;
    }

    // ── LUM rate helper (F-LUM1–F-LUM5) ─────────────────────────────────────

    private async Task<double> GetLumRateAsync(string customerNumber, DateTime since)
    {
        var lumperCustomers = (await _lumperRepo.GetAllAsync()).ToList();
        var lumper = lumperCustomers.FirstOrDefault(l => l.CustomerNumber == customerNumber);

        if (lumper == null)
        {
            // Check whether this customer's parent is on the LUM list at Parent level (F-LUM3)
            var customer = await _customerRepo.GetByNumberAsync(customerNumber);
            if (customer?.ParentCustomerNumber == null) return 0;

            lumper = lumperCustomers.FirstOrDefault(l => l.CustomerNumber == customer.ParentCustomerNumber);
            if (lumper == null || lumper.Level != LumperLevel.Parent) return 0;

            // Parent level: LUM rate = parent LUM charges / all ship-to weights under parent
            var parentLumCharges = (await _accRepo.GetByCustomerAsync(lumper.CustomerNumber, since))
                .Where(c => c.ChargeType == "LUM")
                .ToList();

            var parentWeight = parentLumCharges.Sum(c => c.Weight);
            var parentAmount = parentLumCharges.Sum(c => c.Amount);
            return parentWeight > 0 ? parentAmount / parentWeight : 0;
        }

        if (lumper.Level == LumperLevel.ShipTo)
        {
            // Ship-To level: LUM charges recorded under this customer (F-LUM3)
            var lumCharges = (await _accRepo.GetByCustomerAsync(customerNumber, since))
                .Where(c => c.ChargeType == "LUM")
                .ToList();
            var w = lumCharges.Sum(c => c.Weight);
            var a = lumCharges.Sum(c => c.Amount);
            return w > 0 ? a / w : 0;
        }

        if (lumper.Level == LumperLevel.Parent)
        {
            // Parent called directly: aggregate LUM charges under parent (F-LUM3)
            var lumCharges = (await _accRepo.GetByCustomerAsync(customerNumber, since))
                .Where(c => c.ChargeType == "LUM")
                .ToList();
            var w = lumCharges.Sum(c => c.Weight);
            var a = lumCharges.Sum(c => c.Amount);
            return w > 0 ? a / w : 0;
        }

        return 0;
    }
}
