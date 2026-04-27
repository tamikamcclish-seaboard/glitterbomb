using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Infrastructure.Persistence;

namespace ProjectIssueTracker.Infrastructure.Persistence.Repositories;

public class ProjectMemberRepository : IProjectMemberRepository
{
    private readonly ProjectIssueTrackerDbContext _db;

    public ProjectMemberRepository(ProjectIssueTrackerDbContext db)
    {
        _db = db;
    }

    public async Task<List<ProjectMember>> GetByProjectAsync(int projectId, bool activeOnly = true)
    {
        var query = _db.ProjectMembers
            .Include(m => m.ProjectMemberRoles)
            .ThenInclude(pmr => pmr.ProjectRole)
            .Where(m => m.ProjectId == projectId)
            .AsQueryable();
        if (activeOnly)
            query = query.Where(m => m.IsActive);
        return await query.ToListAsync();
    }

    public async Task<ProjectMember?> GetByIdAsync(int id)
    {
        return await _db.ProjectMembers
            .Include(m => m.ProjectMemberRoles)
            .ThenInclude(pmr => pmr.ProjectRole)
            .FirstOrDefaultAsync(m => m.Id == id);
    }

    public async Task<ProjectMember?> GetByUpnAndProjectAsync(string userUpn, int projectId)
    {
        return await _db.ProjectMembers
            .Include(m => m.ProjectMemberRoles)
            .ThenInclude(pmr => pmr.ProjectRole)
            .FirstOrDefaultAsync(m => m.UserUpn.ToLower() == userUpn.ToLower() && m.ProjectId == projectId);
    }

    public async Task<List<string>> GetEligibleRolesAsync(string userUpn)
    {
        return await _db.ProjectMembers
            .Where(m => m.UserUpn == userUpn && m.IsActive)
            .Select(m => m.Role)
            .Distinct()
            .ToListAsync();
    }

    public async Task<ProjectMember> CreateAsync(ProjectMember member)
    {
        _db.ProjectMembers.Add(member);
        await _db.SaveChangesAsync();
        return member;
    }

    public async Task<ProjectMember> UpdateAsync(ProjectMember member)
    {
        _db.ProjectMembers.Update(member);
        await _db.SaveChangesAsync();
        return member;
    }
}
