using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;
using FreightRateAnalysis.Models.Dtos;

namespace FreightRateAnalysis.Services;

/// <summary>
/// Orchestrates <see cref="LaneRpmService"/>, <see cref="AccService"/>, and
/// <see cref="FreightRateCalculationService"/> to produce a full rate card for a customer.
/// </summary>
public class RateCardService
{
    private readonly ICustomerRepository _customerRepo;
    private readonly IModelSettingsRepository _settingsRepo;
    private readonly LaneRpmService _laneRpmService;
    private readonly AccService _accService;

    // Seaboard pork origins (360 = Guymon OK, 960 = Saint Joseph MO, 440 = Sioux City IA)
    private static readonly (string OriginCode, double DefaultMiles)[] Origins =
    [
        ("360", 450.0),
        ("960", 380.0),
        ("440", 420.0)
    ];

    public RateCardService(
        ICustomerRepository customerRepo,
        IModelSettingsRepository settingsRepo,
        LaneRpmService laneRpmService,
        AccService accService)
    {
        _customerRepo   = customerRepo;
        _settingsRepo   = settingsRepo;
        _laneRpmService = laneRpmService;
        _accService     = accService;
    }

    public async Task<RateCardDto?> GetRateCardAsync(string customerNumber)
    {
        var customer = await _customerRepo.GetByNumberAsync(customerNumber);
        if (customer == null) return null;

        var historySummary = await _customerRepo.GetHistorySummaryAsync(customerNumber);
        if (historySummary == null || historySummary.TotalLoadCount == 0) return null;

        var settings = await _settingsRepo.GetTypedSettingsAsync();
        if (settings == null) return null;

        var avgWeight = historySummary.AvgWeightLbs;
        var m   = FreightRateCalculationService.GetM(avgWeight);
        var soc = FreightRateCalculationService.GetSoc(avgWeight);

        // ACC rate ($/lb) — uses customer data window, not lane window
        var acc = await _accService.ComputeAsync(
            customerNumber,
            [13, 26, 39, 52],
            settings.CustomerDataWindowStart,
            settings.StdDevLimitCustomerHistory);

        // Compute one rate card row per origin
        var rows = new List<RateCardRowDto>();
        foreach (var (originCode, miles) in Origins)
        {
            var laneResult = await _laneRpmService.ComputeAsync(
                originCode,
                customer.DestZ3, customer.DestZ2, customer.DestState, customer.DestRegion,
                settings.LaneDataWindowStart,
                settings.MinWeightLbs,
                settings.StdDevLimitLaneHistory,
                settings.MinimumLoadCount,
                settings.MarketAdjustmentFactor);

            var lh        = FreightRateCalculationService.GetLh(laneResult.Rpm, miles, settings.FullTlWeightMinLbs);
            var fsc       = FreightRateCalculationService.GetFsc(settings.FscRatePerMile, miles, settings.FullTlWeightMinLbs);
            var totalRate = FreightRateCalculationService.GetTotalRate(lh, fsc, acc, soc, m);

            rows.Add(new RateCardRowDto(
                Origin:    originCode,
                Lh:        lh  * 100,
                Fsc:       fsc * 100,
                Acc:       acc * 100,
                Soc:       soc * 100,
                M:         m,
                TotalRate: totalRate * 100,
                LaneLevel: laneResult.LaneLevel));
        }

        return new RateCardDto(customerNumber, avgWeight, rows);
    }

    public async Task<RecalculateResponseDto?> RecalculateAsync(string customerNumber, double overrideWeightLbs)
    {
        var existing = await GetRateCardAsync(customerNumber);
        if (existing == null) return null;

        var m   = FreightRateCalculationService.GetM(overrideWeightLbs);
        var soc = FreightRateCalculationService.GetSoc(overrideWeightLbs);

        var recalcRows = existing.Rows.Select(row => row with
        {
            M         = m,
            Soc       = soc * 100,
            TotalRate = FreightRateCalculationService.GetTotalRate(
                            row.Lh  / 100,
                            row.Fsc / 100,
                            row.Acc / 100,
                            soc, m) * 100
        }).ToList();

        return new RecalculateResponseDto(customerNumber, overrideWeightLbs, recalcRows);
    }
}
