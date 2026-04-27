namespace FreightRateAnalysis.Models;
public record Customer(string CustomerNumber, string CustomerName, string City, string State, string AccountType, string? ParentCustomerNumber, string DestZ3, string DestZ2, string DestState, string DestRegion);
