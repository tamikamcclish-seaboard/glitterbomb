using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Infrastructure.Persistence;

namespace ProjectIssueTracker.Infrastructure.Persistence.Repositories;

public class ProjectRoleRepository : IProjectRoleRepository
{
    private readonly ProjectIssueTrackerDbContext _db;

    public ProjectRoleRepository(ProjectIssueTrackerDbContext db)
    {
        _db = db;
    }

    public async Task<List<ProjectRole>> GetAllAsync(bool activeOnly = false)
    {
        var query = _db.ProjectRoles.AsQueryable();
        if (activeOnly)
            query = query.Where(r => r.IsActive);
        return await query.ToListAsync();
    }

    public async Task<ProjectRole?> GetByIdAsync(int id)
    {
        return await _db.ProjectRoles.FindAsync(id);
    }

    public async Task<ProjectRole> CreateAsync(ProjectRole role)
    {
        _db.ProjectRoles.Add(role);
        await _db.SaveChangesAsync();
        return role;
    }

    public async Task<ProjectRole> UpdateAsync(ProjectRole role)
    {
        _db.ProjectRoles.Update(role);
        await _db.SaveChangesAsync();
        return role;
    }

    public async Task DeleteAsync(int id)
    {
        var role = await _db.ProjectRoles.FindAsync(id);
        if (role != null)
        {
            _db.ProjectRoles.Remove(role);
            await _db.SaveChangesAsync();
        }
    }
}
