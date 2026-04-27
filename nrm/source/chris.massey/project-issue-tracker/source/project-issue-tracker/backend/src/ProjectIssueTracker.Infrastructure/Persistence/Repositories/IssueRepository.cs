using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Infrastructure.Persistence;

namespace ProjectIssueTracker.Infrastructure.Persistence.Repositories;

public class IssueRepository : IIssueRepository
{
    private readonly ProjectIssueTrackerDbContext _db;

    public IssueRepository(ProjectIssueTrackerDbContext db)
    {
        _db = db;
    }

    public async Task<List<Issue>> GetByProjectAsync(int projectId, IssueFilter filter)
    {
        var query = _db.Issues.Where(i => i.ProjectId == projectId).AsQueryable();

        if (filter.Status != null && Enum.TryParse<IssueStatus>(filter.Status, out var statusEnum))
            query = query.Where(i => i.Status == statusEnum);
        if (filter.Severity != null && Enum.TryParse<IssueSeverity>(filter.Severity, out var severityEnum))
            query = query.Where(i => i.Severity == severityEnum);
        if (filter.Priority != null && Enum.TryParse<IssuePriority>(filter.Priority, out var priorityEnum))
            query = query.Where(i => i.Priority == priorityEnum);
        if (filter.Category != null && Enum.TryParse<IssueCategory>(filter.Category, out var categoryEnum))
            query = query.Where(i => i.Category == categoryEnum);
        if (filter.AssigneeUpn != null)
            query = query.Where(i => i.AssigneeUpn == filter.AssigneeUpn);
        if (filter.MilestoneId.HasValue)
            query = query.Where(i => i.IssueMilestone != null && i.IssueMilestone.MilestoneId == filter.MilestoneId.Value);
        if (filter.From.HasValue)
            query = query.Where(i => i.CreatedDate >= filter.From.Value);
        if (filter.To.HasValue)
            query = query.Where(i => i.CreatedDate <= filter.To.Value);
        if (filter.Search != null)
            query = query.Where(i =>
                EF.Functions.Like(i.Title, $"%{filter.Search}%") ||
                (i.AssigneeUpn != null && EF.Functions.Like(i.AssigneeUpn, $"%{filter.Search}%")) ||
                (i.IssueMilestone != null && i.IssueMilestone.Milestone != null && EF.Functions.Like(i.IssueMilestone.Milestone.Name, $"%{filter.Search}%")));

        return await query
            .Include(i => i.IssueMilestone!).ThenInclude(im => im.Milestone)
            .ToListAsync();
    }

    public async Task<Issue?> GetByIdAsync(int id)
    {
        return await _db.Issues
            .Include(i => i.IssueMilestone!).ThenInclude(im => im.Milestone)
            .Include(i => i.Attachments)
            .Include(i => i.Comments)
            .FirstOrDefaultAsync(i => i.Id == id);
    }

    public async Task<Issue?> GetByNumberAsync(int projectId, int issueNumber)
    {
        return await _db.Issues
            .Include(i => i.IssueMilestone!).ThenInclude(im => im.Milestone)
            .Include(i => i.Attachments)
            .Include(i => i.Comments)
            .FirstOrDefaultAsync(i => i.ProjectId == projectId && i.IssueNumber == issueNumber);
    }

    public async Task<int> GetNextIssueNumberAsync(int projectId)
    {
        var max = await _db.Issues
            .Where(i => i.ProjectId == projectId)
            .MaxAsync(i => (int?)i.IssueNumber);
        return (max ?? 0) + 1;
    }

    public async Task<Issue> CreateAsync(Issue issue)
    {
        _db.Issues.Add(issue);
        await _db.SaveChangesAsync();
        return issue;
    }

    public async Task<Issue> UpdateAsync(Issue issue)
    {
        _db.Issues.Update(issue);
        await _db.SaveChangesAsync();
        return issue;
    }
}
