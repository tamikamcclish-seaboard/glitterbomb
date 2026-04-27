using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Infrastructure.Persistence;

namespace ProjectIssueTracker.Infrastructure.Persistence.Repositories;

public class IssueLinkRepository : IIssueLinkRepository
{
    private readonly ProjectIssueTrackerDbContext _db;

    public IssueLinkRepository(ProjectIssueTrackerDbContext db)
    {
        _db = db;
    }

    public async Task<List<IssueLink>> GetByIssueAsync(int issueId)
    {
        return await _db.IssueLinks
            .Where(l => l.SourceIssueId == issueId || l.TargetIssueId == issueId)
            .OrderBy(l => l.CreatedDate)
            .ToListAsync();
    }

    public async Task<IssueLink?> GetByIdAsync(int id)
    {
        return await _db.IssueLinks.FindAsync(id);
    }

    public async Task<IssueLink> CreateAsync(IssueLink link)
    {
        _db.IssueLinks.Add(link);
        await _db.SaveChangesAsync();
        return link;
    }

    public async Task DeleteAsync(IssueLink link)
    {
        _db.IssueLinks.Remove(link);
        await _db.SaveChangesAsync();
    }
}
