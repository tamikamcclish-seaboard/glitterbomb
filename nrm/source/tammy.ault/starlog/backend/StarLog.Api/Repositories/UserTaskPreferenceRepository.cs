using Microsoft.EntityFrameworkCore;
using StarLog.Api.Data;
using StarLog.Api.Models;

namespace StarLog.Api.Repositories;

public class UserTaskPreferenceRepository : IUserTaskPreferenceRepository
{
    private readonly StarLogDbContext _context;

    public UserTaskPreferenceRepository(StarLogDbContext context)
    {
        _context = context;
    }

    public async Task<List<UserTaskPreference>> GetByUserIdAsync(int userId, int top)
    {
        return await _context.UserTaskPreferences
            .Include(p => p.TaskItem)
                .ThenInclude(t => t.Project)
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.UsageCount)
            .ThenByDescending(p => p.LastUsedAt)
            .Take(top)
            .ToListAsync();
    }

    public async Task UpsertAsync(int userId, int taskItemId, int usageCount)
    {
        var existing = await _context.UserTaskPreferences
            .FirstOrDefaultAsync(p => p.UserId == userId && p.TaskId == taskItemId);

        if (existing is not null)
        {
            existing.UsageCount += usageCount;
            existing.LastUsedAt = DateTime.UtcNow;
        }
        else
        {
            _context.UserTaskPreferences.Add(new UserTaskPreference
            {
                UserId = userId,
                TaskId = taskItemId,
                UsageCount = usageCount,
                LastUsedAt = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();
    }
}
