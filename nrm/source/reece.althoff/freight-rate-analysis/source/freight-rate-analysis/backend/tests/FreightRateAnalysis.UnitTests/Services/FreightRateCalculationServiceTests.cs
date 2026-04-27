using FreightRateAnalysis.Services;

namespace FreightRateAnalysis.UnitTests.Services;

/// <summary>
/// Unit tests for the stateless FreightRateCalculationService (SPEC F10, F13, F17, F18, F23).
/// Tests cover all M lookup boundaries, SOC flat fee, LH, FSC, and TotalRate formula.
/// </summary>
public class FreightRateCalculationServiceTests
{
    // ══════════════════════════════════════════════════════════════════════════
    //  M Lookup — boundary tests (F18)
    //  Lower bound inclusive, upper bound exclusive.
    // ══════════════════════════════════════════════════════════════════════════

    [Theory]
    [InlineData(0,      1.00)]   // < 5,000
    [InlineData(4_999,  1.00)]   // < 5,000 upper edge
    [InlineData(5_000,  0.80)]   // ≥ 5,000
    [InlineData(7_499,  0.80)]   // < 7,500 upper edge
    [InlineData(7_500,  0.60)]   // ≥ 7,500
    [InlineData(10_000, 0.40)]   // ≥ 10,000
    [InlineData(15_000, 0.30)]   // ≥ 15,000
    [InlineData(20_000, 0.25)]   // ≥ 20,000
    [InlineData(25_000, 0.15)]   // ≥ 25,000
    [InlineData(30_000, 0.10)]   // ≥ 30,000
    [InlineData(35_000, 0.05)]   // ≥ 35,000
    [InlineData(38_499, 0.05)]   // < 38,500 upper edge
    [InlineData(38_500, 0.00)]   // ≥ 38,500 — FTL threshold
    [InlineData(45_000, 0.00)]   // well above FTL threshold
    public void GetM_ReturnsExpectedMultiplier(double weight, double expectedM)
    {
        var result = FreightRateCalculationService.GetM(weight);

        Assert.Equal(expectedM, result);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  SOC Flat Fee (F23)
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public void GetSocFlatFee_WeightBelowFiveThousand_Returns88Dollars50()
    {
        // Arrange
        const double weight = 0;

        // Act
        var result = FreightRateCalculationService.GetSocFlatFee(weight);

        // Assert
        Assert.Equal(88.50, result);
    }

    [Fact]
    public void GetSocFlatFee_WeightAtFtlThreshold_ReturnsZero()
    {
        // Arrange
        const double weight = 38_500;

        // Act
        var result = FreightRateCalculationService.GetSocFlatFee(weight);

        // Assert
        Assert.Equal(0.00, result);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  GetSoc (F23): flat fee / avg weight
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public void GetSoc_ZeroWeight_ReturnsZero_NoDivideByZero()
    {
        // Arrange / Act
        var result = FreightRateCalculationService.GetSoc(0);

        // Assert
        Assert.Equal(0, result);
    }

    [Fact]
    public void GetSoc_WeightAtFtlThreshold_ReturnsZero()
    {
        // Arrange / Act
        var result = FreightRateCalculationService.GetSoc(38_500);

        // Assert
        Assert.Equal(0.00, result);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  GetLh (F13): (laneRpm × miles) / fullTlWeightMin
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public void GetLh_KnownValues_ReturnsRpmTimesMilesDividedByWeight()
    {
        // Arrange
        const double laneRpm = 2.50;   // $/mile
        const double miles   = 400;
        const double weight  = 45_000; // lbs

        // Act
        var result = FreightRateCalculationService.GetLh(laneRpm, miles, weight);

        // Assert
        var expected = (laneRpm * miles) / weight;
        Assert.Equal(expected, result, 10);
    }

    [Fact]
    public void GetLh_ZeroWeightMin_ReturnsZero_NoDivideByZero()
    {
        // Act
        var result = FreightRateCalculationService.GetLh(2.50, 400, 0);

        // Assert
        Assert.Equal(0, result);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  GetFsc (F17): (fscRatePerMile × miles) / fullTlWeightMin
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public void GetFsc_KnownValues_ReturnsFscRateTimesMilesDividedByWeight()
    {
        // Arrange
        const double fscRate = 0.10;   // $/mile
        const double miles   = 400;
        const double weight  = 45_000; // lbs

        // Act
        var result = FreightRateCalculationService.GetFsc(fscRate, miles, weight);

        // Assert
        var expected = (fscRate * miles) / weight;
        Assert.Equal(expected, result, 10);
    }

    // ══════════════════════════════════════════════════════════════════════════
    //  GetTotalRate (F10): (LH × (M + 1)) + FSC + ACC + SOC
    // ══════════════════════════════════════════════════════════════════════════

    [Fact]
    public void GetTotalRate_KnownValues_VerifiesFormula()
    {
        // Arrange
        const double lh  = 5.0;
        const double fsc = 1.0;
        const double acc = 0.3;
        const double soc = 0.2;
        const double m   = 0.5;

        // Act
        var result = FreightRateCalculationService.GetTotalRate(lh, fsc, acc, soc, m);

        // Assert: (5.0 × 1.5) + 1.0 + 0.3 + 0.2 = 7.5 + 1.5 = 9.0
        Assert.Equal(9.0, result, 10);
    }
}
