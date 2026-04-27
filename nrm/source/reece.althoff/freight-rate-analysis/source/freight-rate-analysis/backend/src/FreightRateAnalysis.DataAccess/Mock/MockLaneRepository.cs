using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;

namespace FreightRateAnalysis.DataAccess.Mock;

/// <summary>
/// Phase 1 in-memory lane repository.
/// Returns all loads from the flat SeedData.LaneHistory list filtered by origin and date.
/// Includes both customer-owned loads and market support loads — the rate service
/// applies further filters (weight ≥ MinWeightForTlAggregation, sigma limit, etc.).
/// </summary>
public class MockLaneRepository : ILaneRepository
{
    public Task<IEnumerable<LaneHistory>> GetByOriginAsync(string origin, DateTime since)
    {
        var loads = SeedData.LaneHistory
            .Where(l => l.Origin == origin && l.ShipDate >= since);

        return Task.FromResult(loads);
    }
}
