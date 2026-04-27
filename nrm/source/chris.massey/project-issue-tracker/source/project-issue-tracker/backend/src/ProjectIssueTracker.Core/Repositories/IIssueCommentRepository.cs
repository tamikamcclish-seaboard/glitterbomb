using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Core.Repositories;

public interface IIssueCommentRepository
{
    Task<List<IssueComment>> GetByIssueAsync(int issueId);
    Task<IssueComment> CreateAsync(IssueComment comment);
}
