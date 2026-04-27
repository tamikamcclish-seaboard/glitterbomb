using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;
using FreightRateAnalysis.Services;
using NSubstitute;

namespace FreightRateAnalysis.UnitTests.Services;

/// <summary>
/// Unit tests for AccService (SPEC F19–F22, F-LUM1–F-LUM5).
/// Covers interval selection, σ-filtering, LUM ShipTo/Parent/Child routing,
/// and the non-LUM baseline path.
/// </summary>
public class AccServiceTests
{
    private readonly IAccessorialRepository _accRepo     = Substitute.For<IAccessorialRepository>();
    private readonly ILumperRepository      _lumperRepo  = Substitute.For<ILumperRepository>();
    private readonly ICustomerRepository    _customerRepo = Substitute.For<ICustomerRepository>();
    private readonly AccService _sut;

    private static readonly DateTime WindowStart = new(2023, 1, 1, 0, 0, 0, DateTimeKind.Utc);
    private static readonly int[]    Intervals   = [13, 26, 52];

    public AccServiceTests()
    {
        _sut = new AccService(_accRepo, _lumperRepo, _customerRepo);

        // Default: no lumper entries, no customer record
        _lumperRepo.GetAllAsync()
            .Returns(Task.FromResult<IEnumerable<LumperCustomer>>([]));
        _customerRepo.GetByNumberAsync(Arg.Any<string>())
            .Returns(Task.FromResult<Customer?>(null));
    }

    // ── Helper ────────────────────────────────────────────────────────────────

    private static AccessorialCharge MakeCharge(
        string id, string customerNumber, string chargeType,
        double amount, double weight) =>
        new(id, customerNumber, chargeType, amount, weight,
            DateTime.UtcNow.AddDays(-30));

    // ══════════════════════════════════════════════════════════════════════════
    //  No charges
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_NoCharges_ReturnsZero()
    {
        // Arrange
        _accRepo.GetByCustomerAsync(Arg.Any<string>(), Arg.Any<DateTime>())
            .Returns(Task.FromResult<IEnumerable<AccessorialCharge>>([]));

        // Act
        var result = await _sut.ComputeAsync("10001", Intervals, WindowStart, 2.0);

        // Assert
        Assert.Equal(0, result);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  13-week interval — Detention charges
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_DetentionChargesIn13WeekInterval_ReturnsCorrectRatePerLb()
    {
        // Arrange: 3 Detention charges × $100 / 10 000 lbs → 300/30 000 = 0.01 $/lb
        var charges = new[]
        {
            MakeCharge("C1", "10001", "Detention", 100, 10_000),
            MakeCharge("C2", "10001", "Detention", 100, 10_000),
            MakeCharge("C3", "10001", "Detention", 100, 10_000),
        };
        _accRepo.GetByCustomerAsync(Arg.Any<string>(), Arg.Any<DateTime>())
            .Returns(Task.FromResult<IEnumerable<AccessorialCharge>>(charges));

        // Act
        var result = await _sut.ComputeAsync("10001", Intervals, WindowStart, 2.0);

        // Assert
        Assert.Equal(0.01, result, 6);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  26-week interval — falls through from 13-week
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_NoDetentionIn13Week_FallsThroughTo26WeekResult()
    {
        // Arrange:
        //   13-week call returns only a non-D/U charge ("Fuel") → skipped
        //   26-week call returns a Detention charge → used
        //   (NSubstitute sequential returns)
        var nonDuCharges = new[] { MakeCharge("C1", "10001", "Fuel",      100, 10_000) };
        var duCharges    = new[] { MakeCharge("C2", "10001", "Detention", 200, 20_000) };

        _accRepo.GetByCustomerAsync("10001", Arg.Any<DateTime>())
            .Returns(
                Task.FromResult<IEnumerable<AccessorialCharge>>(nonDuCharges), // 13-week
                Task.FromResult<IEnumerable<AccessorialCharge>>(duCharges)     // 26-week
            );

        // Act — pass only intervals [13, 26] to control call count
        var result = await _sut.ComputeAsync("10001", [13, 26], WindowStart, 2.0);

        // Assert: 26-week rate = 200/20 000 = 0.01
        Assert.Equal(0.01, result, 6);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  σ-filtering
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_SigmaFilter_RemovesExtremeOutlier()
    {
        // Arrange: 4 normal Detention charges @ $100 + 1 outlier @ $10 000
        //
        //   Amounts: [100, 100, 100, 100, 10 000]
        //   Mean:   2 080,  StdDev ≈ 3 960
        //   StdDevLimit=1.5 → cutoff = 2 080 ± 5 940
        //   Outlier: |10 000 − 2 080| = 7 920 > 5 940 → EXCLUDED
        //   Filtered: [100, 100, 100, 100] → acc = 400/40 000 = 0.01 $/lb
        var charges = new[]
        {
            MakeCharge("C1", "10001", "Detention",   100, 10_000),
            MakeCharge("C2", "10001", "Detention",   100, 10_000),
            MakeCharge("C3", "10001", "Detention",   100, 10_000),
            MakeCharge("C4", "10001", "Detention",   100, 10_000),
            MakeCharge("C5", "10001", "Detention", 10_000, 10_000), // extreme outlier
        };
        _accRepo.GetByCustomerAsync(Arg.Any<string>(), Arg.Any<DateTime>())
            .Returns(Task.FromResult<IEnumerable<AccessorialCharge>>(charges));

        // Act
        var result = await _sut.ComputeAsync("10001", Intervals, WindowStart, stdDevLimitCustomerHistory: 1.5);

        // Assert
        Assert.InRange(result, 0.009, 0.011);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  LUM — ShipTo level
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_LumShipToLevel_AddsLumRateToAccRate()
    {
        // Arrange:
        //   D/U charge:  $100 / 10 000 lbs → acc  = 0.010 $/lb
        //   LUM charge:  $ 50 / 10 000 lbs → lum  = 0.005 $/lb
        //   Expected total = 0.015 $/lb
        var charges = new[]
        {
            MakeCharge("C1", "10001", "Detention", 100, 10_000),
            MakeCharge("C2", "10001", "LUM",        50, 10_000),
        };
        _accRepo.GetByCustomerAsync(Arg.Any<string>(), Arg.Any<DateTime>())
            .Returns(Task.FromResult<IEnumerable<AccessorialCharge>>(charges));
        _lumperRepo.GetAllAsync()
            .Returns(Task.FromResult<IEnumerable<LumperCustomer>>(new[]
            {
                new LumperCustomer("10001", LumperLevel.ShipTo, "admin", DateTime.UtcNow.AddDays(-10)),
            }));

        // Act
        var result = await _sut.ComputeAsync("10001", Intervals, WindowStart, 2.0);

        // Assert
        Assert.Equal(0.015, result, 6);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  LUM — Parent level (direct call)
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_LumParentLevelDirect_ComputesLumRateFromParentCharges()
    {
        // Arrange:
        //   D/U charge:  $100 / 10 000 lbs → acc  = 0.010 $/lb
        //   LUM charge:  $ 60 / 12 000 lbs → lum  = 0.005 $/lb
        //   Expected total = 0.015 $/lb
        var charges = new[]
        {
            MakeCharge("C1", "10001", "Detention", 100, 10_000),
            MakeCharge("C2", "10001", "LUM",        60, 12_000),
        };
        _accRepo.GetByCustomerAsync(Arg.Any<string>(), Arg.Any<DateTime>())
            .Returns(Task.FromResult<IEnumerable<AccessorialCharge>>(charges));
        _lumperRepo.GetAllAsync()
            .Returns(Task.FromResult<IEnumerable<LumperCustomer>>(new[]
            {
                new LumperCustomer("10001", LumperLevel.Parent, "admin", DateTime.UtcNow.AddDays(-10)),
            }));

        // Act
        var result = await _sut.ComputeAsync("10001", Intervals, WindowStart, 2.0);

        // Assert
        Assert.Equal(0.015, result, 6);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  LUM — Child of Parent (indirect lookup)
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_ChildOfParent_UsesParentLumChargesForRate()
    {
        // Arrange:
        //   Child "10002" → ParentCustomerNumber = "10001" (Parent LUM)
        //   Child D/U charges: $100 / 10 000 lbs → acc = 0.010 $/lb
        //   Parent LUM charges: $80 / 16 000 lbs → lum = 0.005 $/lb
        //   Expected total = 0.015 $/lb
        var childCharges = new[]
        {
            MakeCharge("C1", "10002", "Detention", 100, 10_000),
        };
        var parentLumCharges = new[]
        {
            MakeCharge("C2", "10001", "LUM", 80, 16_000),
        };

        _accRepo.GetByCustomerAsync("10002", Arg.Any<DateTime>())
            .Returns(Task.FromResult<IEnumerable<AccessorialCharge>>(childCharges));
        _accRepo.GetByCustomerAsync("10001", Arg.Any<DateTime>())
            .Returns(Task.FromResult<IEnumerable<AccessorialCharge>>(parentLumCharges));

        _customerRepo.GetByNumberAsync("10002")
            .Returns(Task.FromResult<Customer?>(
                new Customer("10002", "Child Co", "Wichita", "KS", "Direct", "10001", "741", "74", "KS", "MW")));

        _lumperRepo.GetAllAsync()
            .Returns(Task.FromResult<IEnumerable<LumperCustomer>>(new[]
            {
                new LumperCustomer("10001", LumperLevel.Parent, "admin", DateTime.UtcNow.AddDays(-10)),
            }));

        // Act
        var result = await _sut.ComputeAsync("10002", Intervals, WindowStart, 2.0);

        // Assert
        Assert.Equal(0.015, result, 6);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  Non-LUM customer
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task ComputeAsync_NonLumCustomer_LumRateIsZeroOnlyDetentionUnloadingCounts()
    {
        // Arrange: customer is NOT on the lumper list → lum = 0
        //   D/U charge: $100 / 10 000 lbs → acc = 0.01 $/lb, lum = 0
        var charges = new[]
        {
            MakeCharge("C1", "10001", "Detention", 100, 10_000),
        };
        _accRepo.GetByCustomerAsync(Arg.Any<string>(), Arg.Any<DateTime>())
            .Returns(Task.FromResult<IEnumerable<AccessorialCharge>>(charges));
        // lumperRepo default in constructor returns empty list → no lumper match

        // Act
        var result = await _sut.ComputeAsync("10001", Intervals, WindowStart, 2.0);

        // Assert
        Assert.Equal(0.01, result, 6);
    }
}
