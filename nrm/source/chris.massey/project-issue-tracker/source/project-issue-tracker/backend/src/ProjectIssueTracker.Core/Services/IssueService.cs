using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Core.Services;

public class IssueService
{
    private readonly IIssueRepository _repo;
    private readonly ISessionContext _session;

    // Valid status transitions — Closed is terminal
    private static readonly Dictionary<IssueStatus, IssueStatus[]> _validTransitions = new()
    {
        [IssueStatus.Open]       = [IssueStatus.InProgress, IssueStatus.Resolved, IssueStatus.Closed],
        [IssueStatus.InProgress] = [IssueStatus.Open, IssueStatus.Resolved, IssueStatus.Closed],
        [IssueStatus.Resolved]   = [IssueStatus.Open, IssueStatus.InProgress],
        [IssueStatus.Closed]     = [],
    };

    public IssueService(IIssueRepository repo, ISessionContext session)
    {
        _repo = repo;
        _session = session;
    }

    public async Task<List<IssueSummaryDto>> GetIssuesAsync(int projectId, IssueFilter filter)
    {
        if (!_session.IsApplicationAdmin() && !_session.CanReadProject(projectId))
            throw new UnauthorizedAccessException($"Access denied to project {projectId}.");

        var issues = await _repo.GetByProjectAsync(projectId, filter);
        return issues.Select(ToSummaryDto).ToList();
    }

    public async Task<IssueDetailDto> GetIssueByIdAsync(int issueId)
    {
        var issue = await _repo.GetByIdAsync(issueId);
        if (issue is null)
            throw new EntityNotFoundException($"Issue {issueId} not found.");
        if (!_session.IsApplicationAdmin() && !_session.CanReadProject(issue.ProjectId))
            throw new UnauthorizedAccessException($"Access denied to project {issue.ProjectId}.");
        return ToDetailDto(issue);
    }

    public async Task<IssueDetailDto> GetIssueByNumberAsync(int projectId, int issueNumber)
    {
        var issue = await _repo.GetByNumberAsync(projectId, issueNumber);
        if (issue is null)
            throw new EntityNotFoundException($"Issue #{issueNumber} in project {projectId} not found.");
        if (!_session.IsApplicationAdmin() && !_session.CanReadProject(projectId))
            throw new UnauthorizedAccessException($"Access denied to project {projectId}.");
        return ToDetailDto(issue);
    }

    public async Task<IssueDetailDto> CreateIssueAsync(int projectId, CreateIssueRequest request)
    {
        if (_session.ActiveRole == SessionConstants.Viewer)
            throw new UnauthorizedAccessException("Viewers cannot create issues.");
        if (!_session.IsApplicationAdmin() && !_session.CanWriteToProject(projectId))
            throw new UnauthorizedAccessException($"Access denied to project {projectId}.");

        var status = IssueStatus.Open;
        if (request.Status is not null && !Enum.TryParse(request.Status, out status))
            throw new ArgumentException($"Invalid issue status: '{request.Status}'.");
        if (!Enum.TryParse<IssueSeverity>(request.Severity, out var severity))
            throw new ArgumentException($"Invalid severity: '{request.Severity}'.");
        if (!Enum.TryParse<IssuePriority>(request.Priority, out var priority))
            throw new ArgumentException($"Invalid priority: '{request.Priority}'.");
        if (!Enum.TryParse<IssueCategory>(request.Category, out var category))
            throw new ArgumentException($"Invalid category: '{request.Category}'.");

        var issueNumber = await _repo.GetNextIssueNumberAsync(projectId);

        var issue = new Issue
        {
            ProjectId = projectId,
            IssueNumber = issueNumber,
            Title = request.Title,
            Description = request.Description,
            Status = status,
            Severity = severity,
            Priority = priority,
            Category = category,
            AssigneeUpn = request.AssigneeUpn,
            CreatedByUpn = _session.UserUpn,
            CreatedDate = DateTime.UtcNow,
            RowVersion = Guid.NewGuid().ToByteArray()
        };

        if (request.MilestoneId.HasValue)
        {
            issue.IssueMilestone = new IssueMilestone
            {
                MilestoneId = request.MilestoneId.Value,
                LinkedByUpn = _session.UserUpn,
                LinkedDate = DateTime.UtcNow
            };
        }

        var created = await _repo.CreateAsync(issue);
        return ToDetailDto(created);
    }

    public async Task<IssueDetailDto> UpdateIssueAsync(int issueId, UpdateIssueRequest request)
    {
        var issue = await _repo.GetByIdAsync(issueId);
        if (issue is null)
            throw new EntityNotFoundException($"Issue {issueId} not found.");
        if (!_session.IsApplicationAdmin() && !_session.CanWriteToProject(issue.ProjectId))
            throw new UnauthorizedAccessException($"Access denied to project {issue.ProjectId}.");

        if (!Enum.TryParse<IssueStatus>(request.Status, out var newStatus))
            throw new ArgumentException($"Invalid issue status: '{request.Status}'.");
        if (!Enum.TryParse<IssueSeverity>(request.Severity, out var severity))
            throw new ArgumentException($"Invalid severity: '{request.Severity}'.");
        if (!Enum.TryParse<IssuePriority>(request.Priority, out var priority))
            throw new ArgumentException($"Invalid priority: '{request.Priority}'.");
        if (!Enum.TryParse<IssueCategory>(request.Category, out var category))
            throw new ArgumentException($"Invalid category: '{request.Category}'.");

        var oldStatus = issue.Status;
        if (oldStatus != newStatus)
        {
            if (!_validTransitions.TryGetValue(oldStatus, out var allowed) || !allowed.Contains(newStatus))
                throw new ArgumentException($"Invalid status transition from '{oldStatus}' to '{newStatus}'.");
        }

        issue.Title = request.Title;
        issue.Description = request.Description;
        issue.Status = newStatus;
        issue.Severity = severity;
        issue.Priority = priority;
        issue.Category = category;
        issue.AssigneeUpn = request.AssigneeUpn;
        issue.ResolutionNotes = request.ResolutionNotes;

        if (newStatus == IssueStatus.Resolved && oldStatus != IssueStatus.Resolved)
        {
            issue.ResolvedByUpn = _session.UserUpn;
            issue.ResolvedDate = DateTime.UtcNow;
        }
        else if (newStatus != IssueStatus.Resolved && issue.ResolvedDate is not null)
        {
            issue.ResolvedByUpn = null;
            issue.ResolvedDate = null;
        }

        if (request.MilestoneId.HasValue)
        {
            if (issue.IssueMilestone is null)
            {
                issue.IssueMilestone = new IssueMilestone
                {
                    MilestoneId = request.MilestoneId.Value,
                    LinkedByUpn = _session.UserUpn,
                    LinkedDate = DateTime.UtcNow
                };
            }
            else
            {
                issue.IssueMilestone.MilestoneId = request.MilestoneId.Value;
            }
        }
        else
        {
            issue.IssueMilestone = null;
        }

        issue.RowVersion = request.RowVersion;

        try
        {
            var updated = await _repo.UpdateAsync(issue);
            return ToDetailDto(updated);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException("Issue was modified by another user.");
        }
    }

    public async Task<IssueDetailDto> PatchIssueStatusAsync(int issueId, PatchIssueStatusRequest request)
    {
        var issue = await _repo.GetByIdAsync(issueId);
        if (issue is null)
            throw new EntityNotFoundException($"Issue {issueId} not found.");
        if (!_session.IsApplicationAdmin() && !_session.CanWriteToProject(issue.ProjectId))
            throw new UnauthorizedAccessException($"Access denied to project {issue.ProjectId}.");

        if (!Enum.TryParse<IssueStatus>(request.Status, out var newStatus))
            throw new ArgumentException($"Invalid issue status: '{request.Status}'.");

        var oldStatus = issue.Status;
        if (oldStatus != newStatus)
        {
            if (!_validTransitions.TryGetValue(oldStatus, out var allowed) || !allowed.Contains(newStatus))
                throw new ArgumentException($"Invalid status transition from '{oldStatus}' to '{newStatus}'.");
        }

        if (newStatus == IssueStatus.Resolved && oldStatus != IssueStatus.Resolved)
        {
            issue.ResolvedByUpn = _session.UserUpn;
            issue.ResolvedDate = DateTime.UtcNow;
        }
        else if (newStatus != IssueStatus.Resolved && issue.ResolvedDate is not null)
        {
            issue.ResolvedByUpn = null;
            issue.ResolvedDate = null;
        }

        issue.Status = newStatus;
        issue.RowVersion = request.RowVersion;

        try
        {
            var updated = await _repo.UpdateAsync(issue);
            return ToDetailDto(updated);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyConflictException("Issue was modified by another user.");
        }
    }

    private static IssueSummaryDto ToSummaryDto(Issue issue) => new(
        issue.Id,
        issue.IssueNumber,
        issue.ProjectId,
        issue.Title,
        issue.Status.ToString(),
        issue.Severity.ToString(),
        issue.Priority.ToString(),
        issue.Category.ToString(),
        issue.AssigneeUpn,
        issue.CreatedByUpn,
        issue.CreatedDate,
        issue.IssueMilestone?.Milestone?.Name,
        issue.RowVersion
    );

    private static IssueDetailDto ToDetailDto(Issue issue) => new(
        issue.Id,
        issue.IssueNumber,
        issue.ProjectId,
        issue.Title,
        issue.Description,
        issue.Status.ToString(),
        issue.Severity.ToString(),
        issue.Priority.ToString(),
        issue.Category.ToString(),
        issue.AssigneeUpn,
        issue.CreatedByUpn,
        issue.CreatedDate,
        issue.ResolvedByUpn,
        issue.ResolvedDate,
        issue.ResolutionNotes,
        issue.IssueMilestone?.MilestoneId,
        issue.IssueMilestone?.Milestone?.Name,
        issue.RowVersion
    );
}
