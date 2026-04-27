namespace FreightRateAnalysis.Models;
public enum LumperLevel { ShipTo, Parent }
public record LumperCustomer(string CustomerNumber, LumperLevel Level, string AddedBy, DateTime AddedAt, string? ParentCustomerNumber = null);
