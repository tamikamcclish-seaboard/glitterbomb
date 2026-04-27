namespace FreightRateAnalysis.Models.Dtos;

public record ModelSettingsDto(
    int LaneDataWindowMonths,
    int MinimumLoadCount,
    double MinWeightLbs,
    double StdDevLimitLaneHistory,
    double MarketAdjustmentFactor,
    int CustomerDataWindowMonths,
    double StdDevLimitCustomerHistory,
    double FullTlWeightMinLbs,
    double DieselSurchargeRpmThreshold,
    double FscRatePerMile,
    bool AutoRunEnabled,
    string ScheduleExpression
);
