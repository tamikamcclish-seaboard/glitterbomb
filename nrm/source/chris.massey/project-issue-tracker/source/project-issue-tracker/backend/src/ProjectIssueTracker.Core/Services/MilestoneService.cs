using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Core.Services;

public class MilestoneService
{
    private readonly IMilestoneRepository _repo;
    private readonly ISessionContext _session;

    public MilestoneService(IMilestoneRepository repo, ISessionContext session)
    {
        _repo = repo;
        _session = session;
    }

    private static string ComputeStatus(Milestone milestone, int openLinkedIssueCount)
    {
        if (openLinkedIssueCount == 0) return "OnTrack";
        if (milestone.TargetDate <= DateTime.UtcNow.AddDays(7)) return "AtRisk";
        return "Blocked";
    }

    public async Task<List<MilestoneDetailDto>> GetMilestonesAsync(int projectId)
    {
        if (!_session.IsApplicationAdmin() && !_session.CanReadProject(projectId))
            throw new UnauthorizedAccessException($"Access denied to project {projectId}.");

        var milestones = await _repo.GetByProjectAsync(projectId);

        var result = new List<MilestoneDetailDto>();
        foreach (var milestone in milestones)
        {
            var openCount = await _repo.GetOpenLinkedIssueCountAsync(milestone.Id);
            result.Add(ToDto(milestone, openCount));
        }

        return result;
    }

    public async Task<MilestoneDetailDto> GetMilestoneByIdAsync(int id)
    {
        var milestone = await _repo.GetByIdAsync(id);
        if (milestone is null)
            throw new EntityNotFoundException($"Milestone {id} not found.");
        if (!_session.IsApplicationAdmin() && !_session.CanReadProject(milestone.ProjectId))
            throw new UnauthorizedAccessException($"Access denied to project {milestone.ProjectId}.");

        var openCount = await _repo.GetOpenLinkedIssueCountAsync(id);
        return ToDto(milestone, openCount);
    }

    public async Task<MilestoneDetailDto> CreateMilestoneAsync(int projectId, CreateMilestoneRequest request)
    {
        if (!_session.IsAdminOnProject(projectId))
            throw new UnauthorizedAccessException("Only project admins can create milestones.");

        var milestone = new Milestone
        {
            ProjectId = projectId,
            Name = request.Name,
            Description = request.Description,
            StartDate = request.StartDate,
            TargetDate = request.TargetDate ?? DateTime.UtcNow.AddYears(1),
            PredecessorMilestoneId = request.PredecessorMilestoneId,
            CreatedByUpn = _session.UserUpn,
            CreatedDate = DateTime.UtcNow
        };

        var created = await _repo.CreateAsync(milestone);
        return await GetMilestoneByIdAsync(created.Id);
    }

    public async Task<MilestoneDetailDto> UpdateMilestoneAsync(int id, UpdateMilestoneRequest request)
    {
        var milestone = await _repo.GetByIdAsync(id);
        if (milestone is null)
            throw new EntityNotFoundException($"Milestone {id} not found.");
        if (!_session.IsAdminOnProject(milestone.ProjectId))
            throw new UnauthorizedAccessException("Only project admins can update milestones.");

        milestone.Name = request.Name;
        milestone.Description = request.Description;
        milestone.StartDate = request.StartDate;
        if (request.TargetDate.HasValue)
            milestone.TargetDate = request.TargetDate.Value;
        milestone.PredecessorMilestoneId = request.PredecessorMilestoneId;

        await _repo.UpdateAsync(milestone);
        return await GetMilestoneByIdAsync(id);
    }

    public async Task DeleteMilestoneAsync(int id)
    {
        var milestone = await _repo.GetByIdAsync(id);
        if (milestone is null)
            throw new EntityNotFoundException($"Milestone {id} not found.");
        if (!_session.IsAdminOnProject(milestone.ProjectId))
            throw new UnauthorizedAccessException("Only project admins can delete milestones.");

        var openCount = await _repo.GetOpenLinkedIssueCountAsync(id);
        if (openCount > 0)
            throw new InvalidOperationException("Cannot delete: has linked open issues.");

        await _repo.DeleteAsync(id);
    }

    private static MilestoneDetailDto ToDto(Milestone milestone, int openCount) =>
        new(
            milestone.Id,
            milestone.ProjectId,
            milestone.Name,
            milestone.Description,
            ComputeStatus(milestone, openCount),
            milestone.StartDate,
            milestone.TargetDate,
            milestone.PredecessorMilestoneId,
            milestone.PredecessorMilestone?.Name,
            openCount
        );
}
