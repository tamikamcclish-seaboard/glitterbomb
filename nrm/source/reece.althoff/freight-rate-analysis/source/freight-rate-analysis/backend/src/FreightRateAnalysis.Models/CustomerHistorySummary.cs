namespace FreightRateAnalysis.Models;

public record CustomerHistorySummary(
    string CustomerNumber,
    string CustomerName,
    double AvgWeightLbs,
    int TotalLoadCount,
    double TotalAccessorialCharges
);
