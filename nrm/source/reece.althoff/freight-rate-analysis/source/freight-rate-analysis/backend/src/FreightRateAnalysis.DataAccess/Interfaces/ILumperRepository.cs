using FreightRateAnalysis.Models;
namespace FreightRateAnalysis.DataAccess.Interfaces;
public interface ILumperRepository {
    Task<IEnumerable<LumperCustomer>> GetAllAsync();
    Task AddAsync(LumperCustomer customer);
    Task RemoveAsync(string customerNumber);
    Task<bool> ExistsAsync(string customerNumber);
}
