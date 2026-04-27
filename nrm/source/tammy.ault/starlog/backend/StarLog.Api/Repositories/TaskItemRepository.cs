using Microsoft.EntityFrameworkCore;
using StarLog.Api.Data;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;

namespace StarLog.Api.Repositories;

public class TaskItemRepository : ITaskItemRepository
{
    private readonly StarLogDbContext _context;

    public TaskItemRepository(StarLogDbContext context)
    {
        _context = context;
    }

    public async Task<List<TaskItem>> GetAllAsync(bool includeInactive)
    {
        var query = _context.Tasks
            .Include(t => t.Project)
            .AsQueryable();

        if (!includeInactive)
            query = query.Where(t => t.IsActive);

        return await query.OrderBy(t => t.Category).ThenBy(t => t.Name).ToListAsync();
    }

    public async Task<TaskItem?> GetByIdAsync(int id)
    {
        return await _context.Tasks
            .Include(t => t.Project)
            .FirstOrDefaultAsync(t => t.Id == id);
    }

    public async Task<List<TaskItem>> GetByCategoryAsync(TaskCategory category, bool includeInactive)
    {
        var query = _context.Tasks
            .Include(t => t.Project)
            .Where(t => t.Category == category);

        if (!includeInactive)
            query = query.Where(t => t.IsActive);

        return await query.OrderBy(t => t.Name).ToListAsync();
    }

    public async Task<List<TaskItem>> GetByProjectIdAsync(int projectId, bool includeInactive)
    {
        var query = _context.Tasks
            .Include(t => t.Project)
            .Where(t => t.ProjectId == projectId);

        if (!includeInactive)
            query = query.Where(t => t.IsActive);

        return await query.OrderBy(t => t.Name).ToListAsync();
    }

    public async Task<TaskItem?> GetByNameAndCategoryAsync(string name, TaskCategory category, int? projectId)
    {
        return await _context.Tasks
            .FirstOrDefaultAsync(t =>
                t.Name.ToLower() == name.ToLower() &&
                t.Category == category &&
                t.ProjectId == projectId);
    }

    public async Task AddAsync(TaskItem taskItem)
    {
        _context.Tasks.Add(taskItem);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(TaskItem taskItem)
    {
        _context.Tasks.Update(taskItem);
        await _context.SaveChangesAsync();
    }
}
