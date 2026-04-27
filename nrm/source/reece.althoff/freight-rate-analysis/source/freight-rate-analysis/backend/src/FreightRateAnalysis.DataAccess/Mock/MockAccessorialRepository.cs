using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;

namespace FreightRateAnalysis.DataAccess.Mock;

/// <summary>
/// Phase 1 in-memory accessorial charge repository.
/// Supports ACC calculation by filtering charges to a specific customer and date window.
/// </summary>
public class MockAccessorialRepository : IAccessorialRepository
{
    public Task<IEnumerable<AccessorialCharge>> GetByCustomerAsync(
        string customerNumber, DateTime since)
    {
        var charges = SeedData.AccessorialCharges
            .Where(c => c.CustomerNumber == customerNumber && c.ChargeDate >= since);

        return Task.FromResult(charges);
    }
}
