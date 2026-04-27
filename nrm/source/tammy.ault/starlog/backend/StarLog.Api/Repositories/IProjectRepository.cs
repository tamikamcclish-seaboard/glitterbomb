using StarLog.Api.Models;

namespace StarLog.Api.Repositories;

public interface IProjectRepository
{
    Task<List<Project>> GetAllAsync(bool includeInactive);
    Task<Project?> GetByIdAsync(int id);
    Task<Project?> GetByNameAsync(string name);
    Task AddAsync(Project project);
    Task UpdateAsync(Project project);
    Task<Dictionary<int, decimal>> GetActualHoursByProjectAsync();
}
