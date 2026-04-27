using FreightRateAnalysis.Models;
using Microsoft.Extensions.Logging;

namespace FreightRateAnalysis.Api.Endpoints;

public static class HomeEndpoints
{
    public static void MapHomeEndpoints(this IEndpointRouteBuilder app)
    {
        var homeGroup = app.MapGroup("/api/home");
        var rootGroup = app.MapGroup("/api");

        homeGroup.MapGet("/tl-rate-history", GetTlRateHistory)
            .WithName("GetTlRateHistory")
            .WithSummary("Get TL rate history for home dashboard chart")
            .WithTags("Home")
            .Produces<IEnumerable<TlRatePointDto>>(StatusCodes.Status200OK);

        rootGroup.MapGet("/diesel-prices", GetDieselPrices)
            .WithName("GetDieselPrices")
            .WithSummary("Get weekly diesel prices (EIA proxy)")
            .WithTags("Home")
            .Produces<IEnumerable<DieselPricePointDto>>(StatusCodes.Status200OK);
    }

    private static IResult GetTlRateHistory()
    {
        // Phase 1: generate 180 daily mock TL rate data points
        // Rates in $/CWT with sin/cos noise around $10.25 base
        const double baseCwt = 10.25;
        const int days = 180;
        var points = new List<TlRatePointDto>(days + 1);

        for (int i = days; i >= 0; i--)
        {
            var d = DateTime.UtcNow.AddDays(-i);
            var noise = (Math.Sin(i * 0.15) * 0.8) + (Math.Cos(i * 0.07) * 0.5);
            var rate = Math.Round(baseCwt + noise, 2);
            points.Add(new TlRatePointDto(d.ToString("yyyy-MM-dd"), rate));
        }

        return Results.Ok(points);
    }

    private static IResult GetDieselPrices(IConfiguration config, ILogger<Program> logger)
    {
        var apiKey = config["EiaApi:ApiKey"];
        logger.LogDebug("Phase 1: returning mock diesel price data (EIA API key present: {HasKey})", !string.IsNullOrEmpty(apiKey));

        // Phase 1: generate 52 weekly mock diesel price points (~$3.35–$3.95/gal range)
        const int weeks = 52;
        var prices = new List<DieselPricePointDto>(weeks);
        var today = DateTime.UtcNow;

        for (int i = 51; i >= 0; i--)
        {
            var d = today.AddDays(-i * 7);
            var basePrice = 3.85 - (i < 26 ? (26 - i) * 0.008 : 0);
            var noise = (Math.Sin(i * 0.4) * 0.06) + (Math.Cos(i * 0.2) * 0.04);
            var value = Math.Round(basePrice + noise, 3);
            prices.Add(new DieselPricePointDto(d.ToString("yyyy-MM-dd"), value));
        }

        return Results.Ok(prices);
    }
}
