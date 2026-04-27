using FreightRateAnalysis.Models;
namespace FreightRateAnalysis.DataAccess.Interfaces;
public interface IAccessorialRepository {
    Task<IEnumerable<AccessorialCharge>> GetByCustomerAsync(string customerNumber, DateTime since);
}
