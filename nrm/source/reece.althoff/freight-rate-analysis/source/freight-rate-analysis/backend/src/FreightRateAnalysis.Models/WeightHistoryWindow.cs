namespace FreightRateAnalysis.Models;

public record WeightHistoryWindow(
    int DaysBack,
    double AvgWeightLbs,
    double MinWeightLbs,
    double MaxWeightLbs,
    int LoadCount
);
