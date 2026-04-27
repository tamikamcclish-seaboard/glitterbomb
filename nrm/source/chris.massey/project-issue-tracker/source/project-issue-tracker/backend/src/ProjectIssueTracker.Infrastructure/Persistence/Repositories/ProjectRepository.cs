using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Infrastructure.Persistence;

namespace ProjectIssueTracker.Infrastructure.Persistence.Repositories;

public class ProjectRepository : IProjectRepository
{
    private readonly ProjectIssueTrackerDbContext _db;

    public ProjectRepository(ProjectIssueTrackerDbContext db)
    {
        _db = db;
    }

    public async Task<List<Project>> GetAllAsync(string? userUpn, bool isAdmin)
    {
        var query = _db.Projects
            .Include(p => p.ProjectMembers)
            .Include(p => p.ProjectTeams).ThenInclude(pt => pt.Team)
            .AsQueryable();

        if (!isAdmin)
        {
            query = query.Where(p => p.ProjectMembers.Any(m => m.UserUpn == userUpn && m.IsActive));
        }

        return await query.ToListAsync();
    }

    public async Task<Project?> GetByIdAsync(int id)
    {
        return await _db.Projects
            .Include(p => p.ProjectMembers)
            .Include(p => p.ProjectTeams).ThenInclude(pt => pt.Team)
            .Include(p => p.Milestones)
            .FirstOrDefaultAsync(p => p.Id == id);
    }

    public async Task<Project?> GetByCodeAsync(string code)
    {
        return await _db.Projects
            .Include(p => p.ProjectMembers)
            .Include(p => p.ProjectTeams).ThenInclude(pt => pt.Team)
            .Include(p => p.Milestones)
            .FirstOrDefaultAsync(p => p.ProjectCode == code);
    }

    public async Task<Project> CreateAsync(Project project)
    {
        _db.Projects.Add(project);
        await _db.SaveChangesAsync();
        return project;
    }

    public async Task<Project> UpdateAsync(Project project)
    {
        _db.Projects.Update(project);
        await _db.SaveChangesAsync();
        return project;
    }
}
