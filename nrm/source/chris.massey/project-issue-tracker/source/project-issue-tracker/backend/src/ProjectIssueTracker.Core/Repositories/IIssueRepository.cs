using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Core.Repositories;

public interface IIssueRepository
{
    Task<List<Issue>> GetByProjectAsync(int projectId, IssueFilter filter);
    Task<Issue?> GetByIdAsync(int id);
    Task<Issue?> GetByNumberAsync(int projectId, int issueNumber);
    Task<int> GetNextIssueNumberAsync(int projectId);
    Task<Issue> CreateAsync(Issue issue);
    Task<Issue> UpdateAsync(Issue issue);
}
