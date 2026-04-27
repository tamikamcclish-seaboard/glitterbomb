using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;

namespace FreightRateAnalysis.DataAccess.Mock;

/// <summary>
/// Phase 1 in-memory model settings repository.
/// Uses a static backing store so setting changes persist across requests
/// for the lifetime of the server process (Phase 1 PoC — single-server).
/// </summary>
public class MockModelSettingsRepository : IModelSettingsRepository
{
    // Static copy — mutations survive request boundaries within the same process
    private static readonly List<ModelSetting> _store =
        new(SeedData.ModelSettings);

    public Task<IEnumerable<ModelSetting>> GetAllAsync() =>
        Task.FromResult<IEnumerable<ModelSetting>>(new List<ModelSetting>(_store));

    public Task UpsertAsync(ModelSetting setting)
    {
        var idx = _store.FindIndex(s => s.SettingKey == setting.SettingKey);
        if (idx >= 0)
            _store[idx] = setting;
        else
            _store.Add(setting);

        return Task.CompletedTask;
    }

    public Task<ModelSettings?> GetTypedSettingsAsync()
    {
        var dict = _store.ToDictionary(s => s.SettingKey, s => s.SettingValue);

        var fscRate        = double.Parse(dict.GetValueOrDefault("FscRatePerMile",               "0.479"));
        var marketAdj      = double.Parse(dict.GetValueOrDefault("MarketAdjustmentFactor",        "0.167"));
        var fullTlWt       = double.Parse(dict.GetValueOrDefault("FullTlWeightMinStandard",       "38500"));
        var minWt          = double.Parse(dict.GetValueOrDefault("MinWeightForTlAggregation",     "30000"));
        var stdDevLane     = double.Parse(dict.GetValueOrDefault("StdDevLimitDefault",            "2.5"));
        var stdDevCust     = double.Parse(dict.GetValueOrDefault("StdDevLimitCustomerHistory",    "1.0"));
        var minCount       = int.Parse(dict.GetValueOrDefault("MinimumLoadCount",                 "3"));
        var laneMonths     = int.Parse(dict.GetValueOrDefault("LaneDataWindowMonths",             "3"));
        var custMonths     = int.Parse(dict.GetValueOrDefault("CustomerDataWindowMonths",         "13"));
        var dieselThresh   = double.Parse(dict.GetValueOrDefault("DieselSurchargeRpmThreshold",   "3.20"));
        var autoRun        = bool.Parse(dict.GetValueOrDefault("AutoRunEnabled",                  "false"));
        var schedExpr      = dict.GetValueOrDefault("ScheduleExpression",                          "0 2 * * 1");

        var typed = new ModelSettings(
            FscRatePerMile:              fscRate,
            MarketAdjustmentFactor:      marketAdj,
            FullTlWeightMinLbs:          fullTlWt,
            MinWeightLbs:                minWt,
            StdDevLimitLaneHistory:      stdDevLane,
            StdDevLimitCustomerHistory:  stdDevCust,
            MinimumLoadCount:            minCount,
            LaneDataWindowMonths:        laneMonths,
            CustomerDataWindowMonths:    custMonths,
            DieselSurchargeRpmThreshold: dieselThresh,
            AutoRunEnabled:              autoRun,
            ScheduleExpression:          schedExpr
        );

        return Task.FromResult<ModelSettings?>(typed);
    }

    public Task SaveAsync(ModelSettings settings)
    {
        // Upsert every field back into the key/value store using the same key names
        // that GetTypedSettingsAsync reads from.
        var updates = new List<ModelSetting>
        {
            new("FscRatePerMile",               settings.FscRatePerMile.ToString(),               "admin", DateTime.UtcNow),
            new("MarketAdjustmentFactor",        settings.MarketAdjustmentFactor.ToString(),        "admin", DateTime.UtcNow),
            new("FullTlWeightMinStandard",       settings.FullTlWeightMinLbs.ToString(),            "admin", DateTime.UtcNow),
            new("MinWeightForTlAggregation",     settings.MinWeightLbs.ToString(),                  "admin", DateTime.UtcNow),
            new("StdDevLimitDefault",            settings.StdDevLimitLaneHistory.ToString(),        "admin", DateTime.UtcNow),
            new("StdDevLimitCustomerHistory",    settings.StdDevLimitCustomerHistory.ToString(),    "admin", DateTime.UtcNow),
            new("MinimumLoadCount",              settings.MinimumLoadCount.ToString(),              "admin", DateTime.UtcNow),
            new("LaneDataWindowMonths",          settings.LaneDataWindowMonths.ToString(),          "admin", DateTime.UtcNow),
            new("CustomerDataWindowMonths",      settings.CustomerDataWindowMonths.ToString(),      "admin", DateTime.UtcNow),
            new("DieselSurchargeRpmThreshold",   settings.DieselSurchargeRpmThreshold.ToString(),  "admin", DateTime.UtcNow),
            new("AutoRunEnabled",                settings.AutoRunEnabled.ToString().ToLower(),      "admin", DateTime.UtcNow),
            new("ScheduleExpression",            settings.ScheduleExpression,                       "admin", DateTime.UtcNow),
        };

        foreach (var setting in updates)
        {
            var idx = _store.FindIndex(s => s.SettingKey == setting.SettingKey);
            if (idx >= 0)
                _store[idx] = setting;
            else
                _store.Add(setting);
        }

        return Task.CompletedTask;
    }
}
