using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Core.Repositories;

public interface ITeamRepository
{
    Task<List<Team>> GetAllAsync(bool activeOnly = false);
    Task<Team?> GetByIdAsync(int id);
    Task<Team> CreateAsync(Team team);
    Task<Team> UpdateAsync(Team team);
    Task DeleteAsync(int id);
}
