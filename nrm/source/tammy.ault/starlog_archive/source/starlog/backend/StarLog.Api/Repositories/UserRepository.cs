using Microsoft.EntityFrameworkCore;
using StarLog.Api.Data;
using StarLog.Api.Models;

namespace StarLog.Api.Repositories;

public class UserRepository : IUserRepository
{
    private readonly StarLogDbContext _context;

    public UserRepository(StarLogDbContext context)
    {
        _context = context;
    }

    public async Task<User?> GetByIdAsync(int id)
    {
        return await _context.Users
            .Include(u => u.Manager)
            .FirstOrDefaultAsync(u => u.Id == id);
    }

    public async Task<User?> GetByEntraObjectIdAsync(string entraObjectId)
    {
        return await _context.Users
            .Include(u => u.Manager)
            .FirstOrDefaultAsync(u => u.EntraObjectId == entraObjectId);
    }

    public async Task<List<User>> GetAllAsync()
    {
        return await _context.Users
            .Include(u => u.Manager)
            .OrderBy(u => u.DisplayName)
            .ToListAsync();
    }

    public async Task<List<User>> GetByManagerIdAsync(int managerId)
    {
        return await _context.Users
            .Include(u => u.Manager)
            .Where(u => u.ManagerId == managerId)
            .OrderBy(u => u.DisplayName)
            .ToListAsync();
    }

    public async Task UpdateAsync(User user)
    {
        _context.Users.Update(user);
        await _context.SaveChangesAsync();
    }

    public async Task<List<User>> GetByEntraObjectIdsAsync(List<string> objectIds)
    {
        return await _context.Users
            .Where(u => objectIds.Contains(u.EntraObjectId))
            .ToListAsync();
    }

    public async Task AddRangeAsync(List<User> users)
    {
        _context.Users.AddRange(users);
        await _context.SaveChangesAsync();
    }

    public async Task BulkUpdateAsync(List<User> users)
    {
        _context.Users.UpdateRange(users);
        await _context.SaveChangesAsync();
    }
}
