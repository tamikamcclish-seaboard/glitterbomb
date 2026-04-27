namespace FreightRateAnalysis.Models.Dtos;

public record RateCardRowDto(
    string Origin,
    double Lh,
    double Fsc,
    double Acc,
    double Soc,
    double M,
    double TotalRate,
    string LaneLevel
);

public record RateCardDto(
    string CustomerNumber,
    double AvgWeightLbs,
    List<RateCardRowDto> Rows
);

public record RecalculateRequestDto(
    string CustomerNumber,
    double OverrideWeightLbs
);

public record RecalculateResponseDto(
    string CustomerNumber,
    double OverrideWeightLbs,
    List<RateCardRowDto> Rows
);
