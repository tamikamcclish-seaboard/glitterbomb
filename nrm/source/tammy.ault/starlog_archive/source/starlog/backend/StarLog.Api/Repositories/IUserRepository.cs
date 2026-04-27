using StarLog.Api.Models;

namespace StarLog.Api.Repositories;

public interface IUserRepository
{
    Task<User?> GetByIdAsync(int id);
    Task<User?> GetByEntraObjectIdAsync(string entraObjectId);
    Task<List<User>> GetAllAsync();
    Task<List<User>> GetByManagerIdAsync(int managerId);
    Task UpdateAsync(User user);
    Task<List<User>> GetByEntraObjectIdsAsync(List<string> objectIds);
    Task AddRangeAsync(List<User> users);
    Task BulkUpdateAsync(List<User> users);
}
