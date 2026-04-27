using FreightRateAnalysis.Models;
namespace FreightRateAnalysis.DataAccess.Interfaces;

public interface IUserRepository
{
    Task<IEnumerable<AppUser>> GetAllAsync();
    Task<IEnumerable<AppUser>> SearchAsync(string query);
    Task<AppUser?> AddAsync(string userId);
    Task RemoveAsync(string userId);
}
