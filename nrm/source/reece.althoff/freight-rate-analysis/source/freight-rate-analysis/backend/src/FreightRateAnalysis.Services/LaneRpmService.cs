using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;

namespace FreightRateAnalysis.Services;

/// <summary>
/// Computes lane RPM using the 4-level fallback hierarchy with σ-filtering
/// and minimum load count gate (SPEC F11–F16).
/// </summary>
public class LaneRpmService
{
    private readonly ILaneRepository _laneRepo;

    public LaneRpmService(ILaneRepository laneRepo) => _laneRepo = laneRepo;

    public record LaneRpmResult(double Rpm, string LaneLevel);

    /// <summary>
    /// Computes the lane RPM for an origin/destination combination.
    /// Falls back through Z3→Z2→State→Region if a level has fewer than
    /// <paramref name="minimumLoadCount"/> qualifying loads after σ-filtering.
    /// Returns Rpm=0 / LaneLevel="No Lane" when no level qualifies.
    /// </summary>
    public async Task<LaneRpmResult> ComputeAsync(
        string origin,
        string customerDestZ3,
        string customerDestZ2,
        string customerDestState,
        string customerDestRegion,
        DateTime laneDataWindowStart,
        double minWeightLbs,
        double stdDevLimit,
        int minimumLoadCount,
        double marketAdjustmentFactor)
    {
        var allLoads = await _laneRepo.GetByOriginAsync(origin, laneDataWindowStart);

        // Filter by minimum weight (F15)
        var weightFiltered = allLoads.Where(l => l.Weight >= minWeightLbs).ToList();

        // Fallback hierarchy (F14)
        var levels = new[]
        {
            (loads: weightFiltered.Where(l => l.DestZ3    == customerDestZ3).ToList(),    label: "Z3\u2192Z3"),
            (loads: weightFiltered.Where(l => l.DestZ2    == customerDestZ2).ToList(),    label: "Z3\u2192Z2"),
            (loads: weightFiltered.Where(l => l.DestState == customerDestState).ToList(), label: "Z3\u2192State"),
            (loads: weightFiltered.Where(l => l.DestRegion== customerDestRegion).ToList(),label: "Z3\u2192Region"),
        };

        foreach (var (loads, label) in levels)
        {
            if (loads.Count < minimumLoadCount) continue;

            // σ-filter: compute RPM per load, remove outliers (F15)
            var rpms = loads.Select(l => l.Miles > 0 ? l.LinehaulCost / l.Miles : 0).ToList();
            var mean = rpms.Average();
            var variance = rpms.Select(r => Math.Pow(r - mean, 2)).Average();
            var stdDev = Math.Sqrt(variance);

            var filtered = loads.Zip(rpms)
                .Where(p => Math.Abs(p.Second - mean) <= stdDevLimit * stdDev)
                .Select(p => p.First)
                .ToList();

            if (filtered.Count < minimumLoadCount) continue;

            var totalCost  = filtered.Sum(l => l.LinehaulCost);
            var totalMiles = filtered.Sum(l => l.Miles);
            var rpm = totalMiles > 0
                ? (totalCost / totalMiles) * (1 + marketAdjustmentFactor)
                : 0;

            return new LaneRpmResult(rpm, label);
        }

        // No qualifying lane found
        return new LaneRpmResult(0, "No Lane");
    }
}
