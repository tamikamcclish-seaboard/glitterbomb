namespace FreightRateAnalysis.Services;

/// <summary>
/// Stateless rate calculation helpers (SPEC F10, F13, F17, F18, F23).
/// All methods return $/lb internally; multiply ×100 for $/CWT display.
/// </summary>
public static class FreightRateCalculationService
{
    // ── M lookup table (F18) — lower inclusive, upper exclusive ──────────────

    /// <summary>Returns the LTL Multiplier (M) for the given average weight in lbs.</summary>
    public static double GetM(double avgWeightLbs)
    {
        if (avgWeightLbs < 5_000)  return 1.00;
        if (avgWeightLbs < 7_500)  return 0.80;
        if (avgWeightLbs < 10_000) return 0.60;
        if (avgWeightLbs < 15_000) return 0.40;
        if (avgWeightLbs < 20_000) return 0.30;
        if (avgWeightLbs < 25_000) return 0.25;
        if (avgWeightLbs < 30_000) return 0.15;
        if (avgWeightLbs < 35_000) return 0.10;
        if (avgWeightLbs < 38_500) return 0.05;
        return 0.00;
    }

    // ── SOC flat fee lookup (F23) ─────────────────────────────────────────────

    /// <summary>Returns the SOC flat fee ($) for the given average weight in lbs.</summary>
    public static double GetSocFlatFee(double avgWeightLbs)
    {
        if (avgWeightLbs < 5_000)  return 88.50;
        if (avgWeightLbs < 7_500)  return 95.50;
        if (avgWeightLbs < 10_000) return 90.25;
        if (avgWeightLbs < 15_000) return 86.75;
        if (avgWeightLbs < 20_000) return 68.00;
        if (avgWeightLbs < 25_000) return 51.00;
        if (avgWeightLbs < 30_000) return 42.50;
        if (avgWeightLbs < 35_000) return 25.50;
        if (avgWeightLbs < 38_500) return 8.50;
        return 0.00;
    }

    /// <summary>Returns SOC in $/lb (F23): flat fee / avg weight.</summary>
    public static double GetSoc(double avgWeightLbs) =>
        avgWeightLbs > 0 ? GetSocFlatFee(avgWeightLbs) / avgWeightLbs : 0;

    // ── LH (F13): TL Rate / Full TL Weight Minimum ───────────────────────────

    /// <summary>
    /// Returns LH in $/lb (F13).
    /// TL Rate = laneRpm × miles; LH = TL Rate / fullTlWeightMin.
    /// </summary>
    public static double GetLh(double laneRpm, double miles, double fullTlWeightMin) =>
        fullTlWeightMin > 0 ? (laneRpm * miles) / fullTlWeightMin : 0;

    // ── FSC (F17) ─────────────────────────────────────────────────────────────

    /// <summary>Returns FSC in $/lb (F17): (fscRatePerMile × miles) / fullTlWeightMin.</summary>
    public static double GetFsc(double fscRatePerMile, double miles, double fullTlWeightMin) =>
        fullTlWeightMin > 0 ? (fscRatePerMile * miles) / fullTlWeightMin : 0;

    // ── Total Rate (F10) ──────────────────────────────────────────────────────

    /// <summary>Returns Total Rate in $/lb (F10): (LH × (M + 1)) + FSC + ACC + SOC.</summary>
    public static double GetTotalRate(double lh, double fsc, double acc, double soc, double m) =>
        (lh * (m + 1)) + fsc + acc + soc;
}
