using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;
using FreightRateAnalysis.Models.Dtos;

namespace FreightRateAnalysis.Services;

public class ModelSettingsService
{
    private readonly IModelSettingsRepository _repo;
    public ModelSettingsService(IModelSettingsRepository repo) => _repo = repo;

    public async Task<ModelSettingsDto> GetAsync()
    {
        var s = await _repo.GetTypedSettingsAsync();
        return s == null
            ? GetDefaults()
            : new ModelSettingsDto(
                s.LaneDataWindowMonths, s.MinimumLoadCount, s.MinWeightLbs,
                s.StdDevLimitLaneHistory, s.MarketAdjustmentFactor,
                s.CustomerDataWindowMonths, s.StdDevLimitCustomerHistory,
                s.FullTlWeightMinLbs, s.DieselSurchargeRpmThreshold,
                s.FscRatePerMile, s.AutoRunEnabled, s.ScheduleExpression);
    }

    public async Task SaveAsync(ModelSettingsDto dto)
    {
        await _repo.SaveAsync(new ModelSettings(
            FscRatePerMile:              dto.FscRatePerMile,
            MarketAdjustmentFactor:      dto.MarketAdjustmentFactor,
            FullTlWeightMinLbs:          dto.FullTlWeightMinLbs,
            MinWeightLbs:                dto.MinWeightLbs,
            StdDevLimitLaneHistory:      dto.StdDevLimitLaneHistory,
            StdDevLimitCustomerHistory:  dto.StdDevLimitCustomerHistory,
            MinimumLoadCount:            dto.MinimumLoadCount,
            LaneDataWindowMonths:        dto.LaneDataWindowMonths,
            CustomerDataWindowMonths:    dto.CustomerDataWindowMonths,
            DieselSurchargeRpmThreshold: dto.DieselSurchargeRpmThreshold,
            AutoRunEnabled:              dto.AutoRunEnabled,
            ScheduleExpression:          dto.ScheduleExpression));
    }

    private static ModelSettingsDto GetDefaults() => new(
        LaneDataWindowMonths:        12,
        MinimumLoadCount:            3,
        MinWeightLbs:                10000,
        StdDevLimitLaneHistory:      2.0,
        MarketAdjustmentFactor:      0.0,
        CustomerDataWindowMonths:    24,
        StdDevLimitCustomerHistory:  2.0,
        FullTlWeightMinLbs:          45000,
        DieselSurchargeRpmThreshold: 3.20,
        FscRatePerMile:              0.10,
        AutoRunEnabled:              false,
        ScheduleExpression:          "0 2 * * 1");
}
