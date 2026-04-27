using Microsoft.EntityFrameworkCore;
using StarLog.Api.Data;
using StarLog.Api.Models;

namespace StarLog.Api.Repositories;

public class ProjectRepository : IProjectRepository
{
    private readonly StarLogDbContext _context;

    public ProjectRepository(StarLogDbContext context)
    {
        _context = context;
    }

    public async Task<List<Project>> GetAllAsync(bool includeInactive)
    {
        var query = _context.Projects.AsQueryable();

        if (!includeInactive)
            query = query.Where(p => p.IsActive);

        return await query.OrderBy(p => p.Name).ToListAsync();
    }

    public async Task<Project?> GetByIdAsync(int id)
    {
        return await _context.Projects.FirstOrDefaultAsync(p => p.Id == id);
    }

    public async Task<Project?> GetByNameAsync(string name)
    {
        return await _context.Projects
            .FirstOrDefaultAsync(p => p.Name.ToLower() == name.ToLower());
    }

    public async Task AddAsync(Project project)
    {
        _context.Projects.Add(project);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(Project project)
    {
        _context.Projects.Update(project);
        await _context.SaveChangesAsync();
    }

    public async Task<Dictionary<int, decimal>> GetActualHoursByProjectAsync()
    {
        // Pull data client-side before aggregation — SQLite cannot Sum decimals server-side
        var lines = await _context.TimeEntryLines
            .Where(l => l.ProjectId != null)
            .Select(l => new { ProjectId = l.ProjectId!.Value, l.Monday, l.Tuesday, l.Wednesday, l.Thursday, l.Friday })
            .ToListAsync();

        return lines
            .GroupBy(l => l.ProjectId)
            .ToDictionary(g => g.Key, g => g.Sum(l => l.Monday + l.Tuesday + l.Wednesday + l.Thursday + l.Friday));
    }
}
