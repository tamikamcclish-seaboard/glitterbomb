using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Core.Repositories;

public interface IProjectRepository
{
    Task<List<Project>> GetAllAsync(string? userUpn, bool isAdmin);
    Task<Project?> GetByIdAsync(int id);
    Task<Project?> GetByCodeAsync(string code);
    Task<Project> CreateAsync(Project project);
    Task<Project> UpdateAsync(Project project);
}
