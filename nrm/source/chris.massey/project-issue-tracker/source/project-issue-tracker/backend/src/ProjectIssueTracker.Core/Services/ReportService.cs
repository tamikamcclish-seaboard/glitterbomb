using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Core.Services;

public class ReportService
{
    private readonly IProjectRepository _projectRepo;
    private readonly IIssueRepository _issueRepo;
    private readonly IMilestoneRepository _milestoneRepo;
    private readonly ISessionContext _session;

    public ReportService(
        IProjectRepository projectRepo,
        IIssueRepository issueRepo,
        IMilestoneRepository milestoneRepo,
        ISessionContext session)
    {
        _projectRepo = projectRepo;
        _issueRepo = issueRepo;
        _milestoneRepo = milestoneRepo;
        _session = session;
    }

    public async Task<ProjectStatusReportDto> GetProjectStatusReportAsync(int projectId)
    {
        var project = await _projectRepo.GetByIdAsync(projectId)
            ?? throw new EntityNotFoundException($"Project {projectId} not found.");

        if (!_session.IsApplicationAdmin() && !_session.CanReadProject(projectId))
            throw new UnauthorizedAccessException("Access denied to this project.");

        var milestones = await _milestoneRepo.GetByProjectAsync(projectId);
        var issues = await _issueRepo.GetByProjectAsync(projectId, new IssueFilter());

        var milestoneDtos = milestones.Select(m => new ReportMilestoneDto(
            m.Name,
            m.Status.ToString(),
            m.StartDate,
            m.TargetDate
        )).ToList();

        var issueDtos = issues.Select(i => new ReportIssueDto(
            $"{project.ProjectCode}-{i.IssueNumber}",
            i.Title,
            i.Status.ToString(),
            i.Severity.ToString(),
            i.Priority.ToString(),
            i.AssigneeUpn,
            i.IssueMilestone?.Milestone?.Name,
            i.Category.ToString(),
            i.CreatedDate
        )).ToList();

        var teamNames = project.ProjectTeams
            .Select(pt => pt.Team?.Name ?? "")
            .Where(n => n.Length > 0)
            .ToList();

        return new ProjectStatusReportDto(
            project.ProjectCode,
            project.Name,
            project.Status.ToString(),
            project.ProjectManagerUpn,
            teamNames,
            project.StartDate,
            project.TargetEndDate,
            milestoneDtos,
            issueDtos
        );
    }
}
