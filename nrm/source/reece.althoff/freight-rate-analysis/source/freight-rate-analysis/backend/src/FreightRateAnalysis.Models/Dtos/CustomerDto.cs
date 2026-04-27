namespace FreightRateAnalysis.Models.Dtos;

public record CustomerDto(
    string CustomerNumber,
    string CustomerName,
    string? ParentCustomerNumber
);

public record CustomerHistorySummaryDto(
    string CustomerNumber,
    string CustomerName,
    double AvgWeightLbs,
    int TotalLoadCount,
    double TotalAccessorialCharges
);

public record WeightHistoryWindowDto(
    int DaysBack,
    double AvgWeightLbs,
    double MinWeightLbs,
    double MaxWeightLbs,
    int LoadCount
);

public record ShipmentRecordDto(
    string ShipmentNumber,
    DateOnly Date,
    string Origin,
    double WeightLbs,
    double RatePerCwt
);
