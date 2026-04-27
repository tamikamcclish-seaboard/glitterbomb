using FluentAssertions;
using NSubstitute;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Services;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Tests.Unit.Services;

public class ReportServiceTests
{
    private readonly IProjectRepository _projectRepo;
    private readonly IIssueRepository _issueRepo;
    private readonly IMilestoneRepository _milestoneRepo;
    private readonly ISessionContext _session;
    private readonly ReportService _sut;

    public ReportServiceTests()
    {
        _projectRepo = Substitute.For<IProjectRepository>();
        _issueRepo = Substitute.For<IIssueRepository>();
        _milestoneRepo = Substitute.For<IMilestoneRepository>();
        _session = Substitute.For<ISessionContext>();
        _sut = new ReportService(_projectRepo, _issueRepo, _milestoneRepo, _session);
    }

    private static Project MakeProject(int id = 1, string code = "PROJ01") => new()
    {
        Id = id,
        ProjectCode = code,
        Name = "Test Project",
        Status = ProjectStatus.Active,
        CreatedByUpn = "admin@test.com",
        CreatedDate = DateTime.UtcNow,
        ProjectTeams = [],
    };

    private static Issue MakeIssue(int id = 1, int projectId = 1, int issueNumber = 1) => new()
    {
        Id = id,
        ProjectId = projectId,
        IssueNumber = issueNumber,
        Title = $"Issue {issueNumber}",
        Status = IssueStatus.Open,
        Severity = IssueSeverity.Medium,
        Priority = IssuePriority.P2,
        Category = IssueCategory.Bug,
        CreatedByUpn = "user@test.com",
        CreatedDate = DateTime.UtcNow,
        RowVersion = [],
    };

    // ── GetProjectStatusReportAsync ────────────────────────────────────────────────────────

    [Fact]
    public async Task GetReport_ProjectNotFound_ThrowsEntityNotFoundException()
    {
        _projectRepo.GetByIdAsync(99).Returns((Project?)null);

        Func<Task> act = () => _sut.GetProjectStatusReportAsync(99);

        await act.Should().ThrowAsync<EntityNotFoundException>();
    }

    [Fact]
    public async Task GetReport_NonMemberUser_ThrowsUnauthorizedAccessException()
    {
        var project = MakeProject(1);
        _projectRepo.GetByIdAsync(1).Returns(project);
        _session.IsApplicationAdmin().Returns(false);
        _session.CanReadProject(1).Returns(false);

        Func<Task> act = () => _sut.GetProjectStatusReportAsync(1);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task GetReport_AdminUser_ReturnsReportForAnyProject()
    {
        var project = MakeProject(1, "ADMIN01");
        _projectRepo.GetByIdAsync(1).Returns(project);
        _session.IsApplicationAdmin().Returns(true);
        _milestoneRepo.GetByProjectAsync(1).Returns(new List<Milestone>());
        _issueRepo.GetByProjectAsync(1, Arg.Any<IssueFilter>()).Returns(new List<Issue>());

        var result = await _sut.GetProjectStatusReportAsync(1);

        result.Should().NotBeNull();
        result.ProjectCode.Should().Be("ADMIN01");
    }

    [Fact]
    public async Task GetReport_MemberUser_ReturnsReport()
    {
        var project = MakeProject(2, "MEMB01");
        _projectRepo.GetByIdAsync(2).Returns(project);
        _session.IsApplicationAdmin().Returns(false);
        _session.CanReadProject(2).Returns(true);
        _milestoneRepo.GetByProjectAsync(2).Returns(new List<Milestone>());
        _issueRepo.GetByProjectAsync(2, Arg.Any<IssueFilter>()).Returns(new List<Issue>());

        var result = await _sut.GetProjectStatusReportAsync(2);

        result.Should().NotBeNull();
        result.ProjectCode.Should().Be("MEMB01");
        result.ProjectName.Should().Be("Test Project");
    }

    [Fact]
    public async Task GetReport_ReturnsCorrectIssueRef()
    {
        var project = MakeProject(3, "ALPHA");
        _projectRepo.GetByIdAsync(3).Returns(project);
        _session.IsApplicationAdmin().Returns(true);
        _milestoneRepo.GetByProjectAsync(3).Returns(new List<Milestone>());

        var issues = new List<Issue>
        {
            MakeIssue(id: 1, projectId: 3, issueNumber: 7),
            MakeIssue(id: 2, projectId: 3, issueNumber: 12),
        };
        _issueRepo.GetByProjectAsync(3, Arg.Any<IssueFilter>()).Returns(issues);

        var result = await _sut.GetProjectStatusReportAsync(3);

        result.Issues.Should().HaveCount(2);
        result.Issues[0].IssueRef.Should().Be("ALPHA-7");
        result.Issues[1].IssueRef.Should().Be("ALPHA-12");
    }
}
