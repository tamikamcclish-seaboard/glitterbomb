using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Core.Repositories;

public interface IMilestoneRepository
{
    Task<List<Milestone>> GetByProjectAsync(int projectId);
    Task<Milestone?> GetByIdAsync(int id);
    Task<int> GetOpenLinkedIssueCountAsync(int milestoneId);
    Task<Milestone> CreateAsync(Milestone milestone);
    Task<Milestone> UpdateAsync(Milestone milestone);
    Task DeleteAsync(int id);
}
