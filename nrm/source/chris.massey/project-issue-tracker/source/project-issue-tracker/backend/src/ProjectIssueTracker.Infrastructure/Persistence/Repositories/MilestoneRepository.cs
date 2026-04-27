using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Infrastructure.Persistence;

namespace ProjectIssueTracker.Infrastructure.Persistence.Repositories;

public class MilestoneRepository : IMilestoneRepository
{
    private readonly ProjectIssueTrackerDbContext _db;

    public MilestoneRepository(ProjectIssueTrackerDbContext db)
    {
        _db = db;
    }

    public async Task<List<Milestone>> GetByProjectAsync(int projectId)
    {
        return await _db.Milestones
            .Include(m => m.IssueMilestones)
            .Include(m => m.PredecessorMilestone)
            .Where(m => m.ProjectId == projectId)
            .ToListAsync();
    }

    public async Task<Milestone?> GetByIdAsync(int id)
    {
        return await _db.Milestones
            .Include(m => m.IssueMilestones)
            .Include(m => m.PredecessorMilestone)
            .FirstOrDefaultAsync(m => m.Id == id);
    }

    public async Task<int> GetOpenLinkedIssueCountAsync(int milestoneId)
    {
        return await _db.IssueMilestones
            .CountAsync(im =>
                im.MilestoneId == milestoneId &&
                im.Issue.Status != IssueStatus.Resolved &&
                im.Issue.Status != IssueStatus.Closed);
    }

    public async Task<Milestone> CreateAsync(Milestone milestone)
    {
        _db.Milestones.Add(milestone);
        await _db.SaveChangesAsync();
        return milestone;
    }

    public async Task<Milestone> UpdateAsync(Milestone milestone)
    {
        _db.Milestones.Update(milestone);
        await _db.SaveChangesAsync();
        return milestone;
    }

    public async Task DeleteAsync(int id)
    {
        var milestone = await _db.Milestones.FindAsync(id);
        if (milestone != null)
        {
            _db.Milestones.Remove(milestone);
            await _db.SaveChangesAsync();
        }
    }
}
