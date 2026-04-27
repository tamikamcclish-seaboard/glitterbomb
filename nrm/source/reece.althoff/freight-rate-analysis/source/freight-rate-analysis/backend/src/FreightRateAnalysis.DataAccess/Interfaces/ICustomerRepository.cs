using FreightRateAnalysis.Models;
namespace FreightRateAnalysis.DataAccess.Interfaces;
public interface ICustomerRepository {
    Task<Customer?> GetByNumberAsync(string customerNumber);
    Task<IEnumerable<LaneHistory>> GetLaneHistoryAsync(string customerNumber);
    Task<IEnumerable<AccessorialCharge>> GetAccessorialChargesAsync(string customerNumber);
    Task<CustomerHistorySummary?> GetHistorySummaryAsync(string customerNumber);
    Task<IEnumerable<WeightHistoryWindow>> GetWeightHistoryAsync(string customerNumber);
    Task<IEnumerable<ShipmentRecord>> GetShipmentHistoryAsync(string customerNumber);
}
