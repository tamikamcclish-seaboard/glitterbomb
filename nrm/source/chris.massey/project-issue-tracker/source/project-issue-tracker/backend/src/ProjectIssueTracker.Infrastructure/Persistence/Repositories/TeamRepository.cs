using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Infrastructure.Persistence;

namespace ProjectIssueTracker.Infrastructure.Persistence.Repositories;

public class TeamRepository : ITeamRepository
{
    private readonly ProjectIssueTrackerDbContext _db;

    public TeamRepository(ProjectIssueTrackerDbContext db)
    {
        _db = db;
    }

    public async Task<List<Team>> GetAllAsync(bool activeOnly = false)
    {
        var query = _db.Teams.AsQueryable();
        if (activeOnly)
            query = query.Where(t => t.IsActive);
        return await query.ToListAsync();
    }

    public async Task<Team?> GetByIdAsync(int id)
    {
        return await _db.Teams.FindAsync(id);
    }

    public async Task<Team> CreateAsync(Team team)
    {
        _db.Teams.Add(team);
        await _db.SaveChangesAsync();
        return team;
    }

    public async Task<Team> UpdateAsync(Team team)
    {
        _db.Teams.Update(team);
        await _db.SaveChangesAsync();
        return team;
    }

    public async Task DeleteAsync(int id)
    {
        var team = await _db.Teams.FindAsync(id);
        if (team != null)
        {
            _db.Teams.Remove(team);
            await _db.SaveChangesAsync();
        }
    }
}
