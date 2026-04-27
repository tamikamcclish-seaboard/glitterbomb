using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Infrastructure.Persistence;

namespace ProjectIssueTracker.Infrastructure.Persistence.Repositories;

public class IssueCommentRepository : IIssueCommentRepository
{
    private readonly ProjectIssueTrackerDbContext _db;

    public IssueCommentRepository(ProjectIssueTrackerDbContext db)
    {
        _db = db;
    }

    public async Task<List<IssueComment>> GetByIssueAsync(int issueId)
    {
        return await _db.IssueComments
            .Where(c => c.IssueId == issueId)
            .OrderBy(c => c.CreatedDate)
            .ToListAsync();
    }

    public async Task<IssueComment> CreateAsync(IssueComment comment)
    {
        _db.IssueComments.Add(comment);
        await _db.SaveChangesAsync();
        return comment;
    }
}
