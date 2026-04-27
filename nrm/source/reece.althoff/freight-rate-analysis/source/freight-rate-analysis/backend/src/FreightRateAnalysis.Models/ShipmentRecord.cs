namespace FreightRateAnalysis.Models;

public record ShipmentRecord(
    string ShipmentNumber,
    DateOnly Date,
    string Origin,
    double WeightLbs,
    double RatePerCwt
);
