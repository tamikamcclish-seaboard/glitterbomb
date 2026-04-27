namespace FreightRateAnalysis.Models;
public record LaneHistory(string LoadId, string Origin, string DestZ3, string DestZ2, string DestState, string DestRegion, double Miles, double LinehaulCost, double Weight, DateTime ShipDate);
