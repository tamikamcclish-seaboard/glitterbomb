using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Core.Repositories;

public interface IProjectRoleRepository
{
    Task<List<ProjectRole>> GetAllAsync(bool activeOnly = false);
    Task<ProjectRole?> GetByIdAsync(int id);
    Task<ProjectRole> CreateAsync(ProjectRole role);
    Task<ProjectRole> UpdateAsync(ProjectRole role);
    Task DeleteAsync(int id);
}
