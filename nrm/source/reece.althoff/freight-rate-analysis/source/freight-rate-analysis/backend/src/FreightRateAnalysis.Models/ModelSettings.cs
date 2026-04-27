namespace FreightRateAnalysis.Models;

/// <summary>
/// Strongly-typed runtime settings derived from the <see cref="ModelSetting"/> key/value store.
/// </summary>
public record ModelSettings(
    double FscRatePerMile,
    double MarketAdjustmentFactor,
    double FullTlWeightMinLbs,
    double MinWeightLbs,
    double StdDevLimitLaneHistory,
    double StdDevLimitCustomerHistory,
    int MinimumLoadCount,
    int LaneDataWindowMonths,
    int CustomerDataWindowMonths,
    double DieselSurchargeRpmThreshold,
    bool AutoRunEnabled,
    string ScheduleExpression
)
{
    /// <summary>Computed start date for lane data window; used by existing services.</summary>
    public DateTime LaneDataWindowStart => DateTime.UtcNow.AddMonths(-LaneDataWindowMonths);

    /// <summary>Computed start date for customer data window; used by existing services.</summary>
    public DateTime CustomerDataWindowStart => DateTime.UtcNow.AddMonths(-CustomerDataWindowMonths);
}
