using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Core.Repositories;

public interface IIssueLinkRepository
{
    Task<List<IssueLink>> GetByIssueAsync(int issueId);
    Task<IssueLink> CreateAsync(IssueLink link);
    Task<IssueLink?> GetByIdAsync(int id);
    Task DeleteAsync(IssueLink link);
}
