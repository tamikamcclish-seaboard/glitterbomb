using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;
using FreightRateAnalysis.Services;
using NSubstitute;

namespace FreightRateAnalysis.UnitTests.Services;

/// <summary>
/// Unit tests for LaneRpmService (SPEC F11–F16).
/// Covers fallback hierarchy, σ-filtering, minimum load count gate,
/// market adjustment factor, and weight pre-filter.
/// </summary>
public class LaneRpmServiceTests
{
    private readonly ILaneRepository _laneRepo = Substitute.For<ILaneRepository>();
    private readonly LaneRpmService  _sut;

    private static readonly DateTime WindowStart = new(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    // Destination identifiers shared across tests
    private const string DestZ3     = "670";
    private const string DestZ2     = "67";
    private const string DestState  = "KS";
    private const string DestRegion = "MW";
    private const string Origin     = "360";

    public LaneRpmServiceTests() => _sut = new LaneRpmService(_laneRepo);

    // ── Helper ────────────────────────────────────────────────────────────────

    private static LaneHistory MakeLane(
        string destZ3,
        string destZ2,
        string destState,
        string destRegion,
        double miles        = 400,
        double linehaulCost = 1_000,
        double weight       = 30_000) =>
        new("LD001", Origin, destZ3, destZ2, destState, destRegion,
            miles, linehaulCost, weight, DateTime.UtcNow.AddDays(-30));

    // ══════════════════════════════════════════════════════════════════════════
    //  Fallback hierarchy
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_Z3Z3MatchWithEnoughLoads_ReturnsZ3Z3Label()
    {
        // Arrange
        var loads = Enumerable.Range(1, 3)
            .Select(_ => MakeLane(DestZ3, DestZ2, DestState, DestRegion))
            .ToList();
        _laneRepo.GetByOriginAsync(Arg.Any<string>(), Arg.Any<DateTime>()).Returns(loads);

        // Act
        var result = await _sut.ComputeAsync(
            Origin, DestZ3, DestZ2, DestState, DestRegion,
            WindowStart, minWeightLbs: 1_000, stdDevLimit: 2.0,
            minimumLoadCount: 3, marketAdjustmentFactor: 0.0);

        // Assert
        Assert.Equal("Z3\u2192Z3", result.LaneLevel);
        Assert.True(result.Rpm > 0);
    }

    [Fact]
    public async Task ComputeAsync_Z3Z3InsufficientLoads_FallsThroughToZ3Z2()
    {
        // Arrange: 1 Z3→Z3 load (below minimumLoadCount=2) + 3 Z3→Z2 loads
        var z3z3Load  = MakeLane(DestZ3, DestZ2, DestState, DestRegion);
        var z3z2Loads = Enumerable.Range(1, 3)
            .Select(_ => MakeLane("671", DestZ2, DestState, DestRegion))   // different Z3
            .ToList();
        var allLoads  = new List<LaneHistory> { z3z3Load }.Concat(z3z2Loads).ToList();
        _laneRepo.GetByOriginAsync(Arg.Any<string>(), Arg.Any<DateTime>()).Returns(allLoads);

        // Act — minimumLoadCount=2 so Z3→Z3 tier (1 load) is skipped
        var result = await _sut.ComputeAsync(
            Origin, DestZ3, DestZ2, DestState, DestRegion,
            WindowStart, minWeightLbs: 1_000, stdDevLimit: 2.0,
            minimumLoadCount: 2, marketAdjustmentFactor: 0.0);

        // Assert
        Assert.Equal("Z3\u2192Z2", result.LaneLevel);
    }

    [Fact]
    public async Task ComputeAsync_Z3Z2MatchFound_ReturnsZ3Z2Label()
    {
        // Arrange: no Z3→Z3 match (different destZ3), Z3→Z2 match exists
        var loads = Enumerable.Range(1, 3)
            .Select(_ => MakeLane("671", DestZ2, DestState, DestRegion))   // matches Z2 only
            .ToList();
        _laneRepo.GetByOriginAsync(Arg.Any<string>(), Arg.Any<DateTime>()).Returns(loads);

        // Act
        var result = await _sut.ComputeAsync(
            Origin, DestZ3, DestZ2, DestState, DestRegion,
            WindowStart, minWeightLbs: 1_000, stdDevLimit: 2.0,
            minimumLoadCount: 2, marketAdjustmentFactor: 0.0);

        // Assert
        Assert.Equal("Z3\u2192Z2", result.LaneLevel);
    }

    [Fact]
    public async Task ComputeAsync_NoQualifyingLevelAtAnyTier_ReturnsNoLaneWithZeroRpm()
    {
        // Arrange: empty set — no loads for origin
        _laneRepo.GetByOriginAsync(Arg.Any<string>(), Arg.Any<DateTime>())
            .Returns(new List<LaneHistory>());

        // Act
        var result = await _sut.ComputeAsync(
            Origin, DestZ3, DestZ2, DestState, DestRegion,
            WindowStart, minWeightLbs: 1_000, stdDevLimit: 2.0,
            minimumLoadCount: 1, marketAdjustmentFactor: 0.0);

        // Assert
        Assert.Equal("No Lane", result.LaneLevel);
        Assert.Equal(0, result.Rpm);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  σ-filtering
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_SigmaFiltering_RemovesExtremeRpmOutlier()
    {
        // Arrange: 4 normal loads @ $1 000 / 400 mi = 2.50 $/mi
        //          1 outlier     @ $4 000 / 400 mi = 10.00 $/mi
        // Mean ≈ (4×2.50 + 10.00)/5 = 4.00; stdDev ≈ 3.29
        // stdDevLimit=1.5 → cutoff = 4.00 ± 4.93; outlier (10.00 - 4.00 = 6.00 > 4.93) excluded
        var normalLoads = Enumerable.Range(1, 4)
            .Select(_ => MakeLane(DestZ3, DestZ2, DestState, DestRegion,
                miles: 400, linehaulCost: 1_000, weight: 30_000))
            .ToList();
        var outlier = MakeLane(DestZ3, DestZ2, DestState, DestRegion,
            miles: 400, linehaulCost: 4_000, weight: 30_000);
        var allLoads = normalLoads.Concat(new[] { outlier }).ToList();
        _laneRepo.GetByOriginAsync(Arg.Any<string>(), Arg.Any<DateTime>()).Returns(allLoads);

        // Act
        var result = await _sut.ComputeAsync(
            Origin, DestZ3, DestZ2, DestState, DestRegion,
            WindowStart, minWeightLbs: 1_000, stdDevLimit: 1.5,
            minimumLoadCount: 1, marketAdjustmentFactor: 0.0);

        // Assert: RPM should be close to 2.50 (4 normal loads, outlier excluded)
        Assert.Equal("Z3\u2192Z3", result.LaneLevel);
        Assert.InRange(result.Rpm, 2.40, 2.60);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  Minimum load count
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_MinimumLoadCountOne_SingleLoadQualifies()
    {
        // Arrange: exactly 1 matching load
        var load = MakeLane(DestZ3, DestZ2, DestState, DestRegion,
            miles: 400, linehaulCost: 1_000, weight: 30_000);
        _laneRepo.GetByOriginAsync(Arg.Any<string>(), Arg.Any<DateTime>())
            .Returns(new List<LaneHistory> { load });

        // Act
        var result = await _sut.ComputeAsync(
            Origin, DestZ3, DestZ2, DestState, DestRegion,
            WindowStart, minWeightLbs: 1_000, stdDevLimit: 2.0,
            minimumLoadCount: 1, marketAdjustmentFactor: 0.0);

        // Assert
        Assert.Equal("Z3\u2192Z3", result.LaneLevel);
        Assert.True(result.Rpm > 0);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  Market adjustment factor
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_MarketAdjustmentFactor_IncreasesRpmByFivePercent()
    {
        // Arrange: 3 loads, totalCost=3 000, totalMiles=1 200 → base RPM = 2.50
        var loads = Enumerable.Range(1, 3)
            .Select(_ => MakeLane(DestZ3, DestZ2, DestState, DestRegion,
                miles: 400, linehaulCost: 1_000, weight: 30_000))
            .ToList();
        _laneRepo.GetByOriginAsync(Arg.Any<string>(), Arg.Any<DateTime>()).Returns(loads);

        // Act (baseline — no adjustment)
        var baseline = await _sut.ComputeAsync(
            Origin, DestZ3, DestZ2, DestState, DestRegion,
            WindowStart, minWeightLbs: 1_000, stdDevLimit: 2.0,
            minimumLoadCount: 1, marketAdjustmentFactor: 0.0);

        // Act (5% adjustment)
        var adjusted = await _sut.ComputeAsync(
            Origin, DestZ3, DestZ2, DestState, DestRegion,
            WindowStart, minWeightLbs: 1_000, stdDevLimit: 2.0,
            minimumLoadCount: 1, marketAdjustmentFactor: 0.05);

        // Assert: adjusted / baseline ≈ 1.05
        Assert.True(adjusted.Rpm > baseline.Rpm);
        var ratio = adjusted.Rpm / baseline.Rpm;
        Assert.InRange(ratio, 1.049, 1.051);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  Weight filter (F15)
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_WeightFilter_ExcludesLoadsBeforeMinWeightLbs()
    {
        // Arrange: 1 heavy load (40 000 lbs), 1 light load (500 lbs — below threshold)
        var heavyLoad = MakeLane(DestZ3, DestZ2, DestState, DestRegion,
            miles: 400, linehaulCost: 1_000, weight: 40_000);
        var lightLoad = MakeLane(DestZ3, DestZ2, DestState, DestRegion,
            miles: 400, linehaulCost: 1_000, weight: 500);
        _laneRepo.GetByOriginAsync(Arg.Any<string>(), Arg.Any<DateTime>())
            .Returns(new List<LaneHistory> { heavyLoad, lightLoad });

        // Act: minWeightLbs=1 000 → light load (500) excluded
        var result = await _sut.ComputeAsync(
            Origin, DestZ3, DestZ2, DestState, DestRegion,
            WindowStart, minWeightLbs: 1_000, stdDevLimit: 2.0,
            minimumLoadCount: 1, marketAdjustmentFactor: 0.0);

        // Assert: only the heavy load contributes → RPM = 1 000/400 = 2.50
        Assert.Equal("Z3\u2192Z3", result.LaneLevel);
        Assert.InRange(result.Rpm, 2.45, 2.55);
    }
}
