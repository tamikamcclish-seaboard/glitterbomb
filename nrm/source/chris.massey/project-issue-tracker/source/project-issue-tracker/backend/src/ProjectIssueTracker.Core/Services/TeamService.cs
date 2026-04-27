using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Core.Services;

public class TeamService
{
    private readonly ITeamRepository _repo;
    private readonly ISessionContext _session;

    public TeamService(ITeamRepository repo, ISessionContext session)
    {
        _repo = repo;
        _session = session;
    }

    public async Task<List<TeamDto>> GetTeamsAsync(bool activeOnly = false)
    {
        var teams = await _repo.GetAllAsync(activeOnly);
        return teams.Select(ToDto).ToList();
    }

    public async Task<TeamDto> GetTeamByIdAsync(int id)
    {
        var team = await _repo.GetByIdAsync(id);
        if (team is null)
            throw new EntityNotFoundException($"Team {id} not found.");
        return ToDto(team);
    }

    public async Task<TeamDto> CreateTeamAsync(CreateTeamRequest request)
    {
        if (!_session.IsApplicationAdmin())
            throw new UnauthorizedAccessException("Only application admins can create teams.");

        var team = new Team
        {
            Name = request.Name,
            Description = request.Description,
            IsActive = true,
            CreatedByUpn = _session.UserUpn,
            CreatedDate = DateTime.UtcNow
        };

        var created = await _repo.CreateAsync(team);
        return ToDto(created);
    }

    public async Task<TeamDto> UpdateTeamAsync(int id, UpdateTeamRequest request)
    {
        var team = await _repo.GetByIdAsync(id);
        if (team is null)
            throw new EntityNotFoundException($"Team {id} not found.");
        if (!_session.IsApplicationAdmin())
            throw new UnauthorizedAccessException("Only application admins can update teams.");

        team.Name = request.Name;
        team.Description = request.Description;

        var updated = await _repo.UpdateAsync(team);
        return ToDto(updated);
    }

    public async Task<TeamDto> PatchTeamStatusAsync(int id, bool isActive)
    {
        var team = await _repo.GetByIdAsync(id);
        if (team is null)
            throw new EntityNotFoundException($"Team {id} not found.");
        if (!_session.IsApplicationAdmin())
            throw new UnauthorizedAccessException("Only application admins can update teams.");

        team.IsActive = isActive;
        var updated = await _repo.UpdateAsync(team);
        return ToDto(updated);
    }

    public async Task DeleteTeamAsync(int id)
    {
        var team = await _repo.GetByIdAsync(id);
        if (team is null)
            throw new EntityNotFoundException($"Team {id} not found.");
        if (!_session.IsApplicationAdmin())
            throw new UnauthorizedAccessException("Only application admins can delete teams.");

        await _repo.DeleteAsync(id);
    }

    private static TeamDto ToDto(Team team) =>
        new(team.Id, team.Name, team.Description, team.IsActive);
}
