using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Update;
using NSubstitute;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Services;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Tests.Unit.Services;

public class IssueServiceTests
{
    private readonly IIssueRepository _repo;
    private readonly ISessionContext _session;
    private readonly IssueService _sut;

    public IssueServiceTests()
    {
        _repo = Substitute.For<IIssueRepository>();
        _session = Substitute.For<ISessionContext>();
        _sut = new IssueService(_repo, _session);
    }

    private static Issue MakeIssue(int id = 1, int projectId = 10, IssueStatus status = IssueStatus.Open) => new()
    {
        Id = id,
        ProjectId = projectId,
        IssueNumber = 1,
        Title = "Test Issue",
        Status = status,
        Severity = IssueSeverity.Medium,
        Priority = IssuePriority.P1,
        Category = IssueCategory.Bug,
        CreatedByUpn = "creator@test.com",
        CreatedDate = DateTime.UtcNow,
        RowVersion = Guid.NewGuid().ToByteArray(),
    };

    private static CreateIssueRequest MakeCreateRequest() =>
        new("New Issue", null, "Medium", "P1", "Bug", null, null, null);

    private static UpdateIssueRequest MakeUpdateRequest(string status = "Open") =>
        new("Updated Title", null, status, "Medium", "P1", "Bug", null, null, null, Guid.NewGuid().ToByteArray());

    // ── GetIssuesAsync ──────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task GetIssuesAsync_NoReadAccess_ThrowsUnauthorizedAccessException()
    {
        _session.IsApplicationAdmin().Returns(false);
        _session.CanReadProject(10).Returns(false);

        Func<Task> act = () => _sut.GetIssuesAsync(10, new IssueFilter());

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
        await _repo.DidNotReceive().GetByProjectAsync(Arg.Any<int>(), Arg.Any<IssueFilter>());
    }

    // ── GetIssueByIdAsync ───────────────────────────────────────────────────────────────────

    [Fact]
    public async Task GetIssueByIdAsync_NotFound_ThrowsEntityNotFoundException()
    {
        _repo.GetByIdAsync(99).Returns((Issue?)null);

        Func<Task> act = () => _sut.GetIssueByIdAsync(99);

        await act.Should().ThrowAsync<EntityNotFoundException>();
    }

    [Fact]
    public async Task GetIssueByIdAsync_NoAccess_ThrowsUnauthorizedAccessException()
    {
        var issue = MakeIssue(1, 10);
        _repo.GetByIdAsync(1).Returns(issue);
        _session.IsApplicationAdmin().Returns(false);
        _session.CanReadProject(10).Returns(false);

        Func<Task> act = () => _sut.GetIssueByIdAsync(1);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task GetIssueByIdAsync_HasAccess_ReturnsMappedDto()
    {
        var issue = MakeIssue(1, 10);
        _repo.GetByIdAsync(1).Returns(issue);
        _session.IsApplicationAdmin().Returns(true);

        var result = await _sut.GetIssueByIdAsync(1);

        result.Should().NotBeNull();
        result.Id.Should().Be(1);
        result.Title.Should().Be("Test Issue");
    }

    // ── CreateIssueAsync ────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task CreateIssueAsync_ViewerRole_ThrowsUnauthorizedAccessException()
    {
        _session.ActiveRole.Returns(SessionConstants.Viewer);

        Func<Task> act = () => _sut.CreateIssueAsync(10, MakeCreateRequest());

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
        await _repo.DidNotReceive().CreateAsync(Arg.Any<Issue>());
    }

    [Fact]
    public async Task CreateIssueAsync_Valid_SetsCreatedByUpn()
    {
        _session.ActiveRole.Returns(SessionConstants.Member);
        _session.IsApplicationAdmin().Returns(true);
        _session.UserUpn.Returns("creator@test.com");
        _repo.GetNextIssueNumberAsync(10).Returns(1);
        _repo.CreateAsync(Arg.Any<Issue>()).Returns(ci => ci.ArgAt<Issue>(0));

        var result = await _sut.CreateIssueAsync(10, MakeCreateRequest());

        result.CreatedByUpn.Should().Be("creator@test.com");
    }

    [Fact]
    public async Task CreateIssueAsync_Valid_SetsDefaultStatusOpen()
    {
        _session.ActiveRole.Returns(SessionConstants.Member);
        _session.IsApplicationAdmin().Returns(true);
        _session.UserUpn.Returns("creator@test.com");
        _repo.GetNextIssueNumberAsync(10).Returns(1);
        _repo.CreateAsync(Arg.Any<Issue>()).Returns(ci => ci.ArgAt<Issue>(0));

        var result = await _sut.CreateIssueAsync(10, MakeCreateRequest());

        result.Status.Should().Be("Open");
    }

    [Fact]
    public async Task CreateIssueAsync_Valid_IssueNumberFromRepo()
    {
        _session.ActiveRole.Returns(SessionConstants.Member);
        _session.IsApplicationAdmin().Returns(true);
        _session.UserUpn.Returns("creator@test.com");
        _repo.GetNextIssueNumberAsync(10).Returns(42);
        _repo.CreateAsync(Arg.Any<Issue>()).Returns(ci => ci.ArgAt<Issue>(0));

        var result = await _sut.CreateIssueAsync(10, MakeCreateRequest());

        result.IssueNumber.Should().Be(42);
    }

    // ── UpdateIssueAsync ────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task UpdateIssueAsync_InvalidStatusTransition_ThrowsArgumentException()
    {
        // Closed is terminal — any transition from Closed throws
        var issue = MakeIssue(1, 10, IssueStatus.Closed);
        _repo.GetByIdAsync(1).Returns(issue);
        _session.IsApplicationAdmin().Returns(true);

        Func<Task> act = () => _sut.UpdateIssueAsync(1, MakeUpdateRequest("Open"));

        await act.Should().ThrowAsync<ArgumentException>()
            .WithMessage("*Closed*");
    }

    [Fact]
    public async Task UpdateIssueAsync_ValidTransition_InProgressToResolved_SetsResolvedFields()
    {
        var issue = MakeIssue(1, 10, IssueStatus.InProgress);
        _repo.GetByIdAsync(1).Returns(issue);
        _session.IsApplicationAdmin().Returns(true);
        _session.UserUpn.Returns("resolver@test.com");

        Issue? captured = null;
        _repo.UpdateAsync(Arg.Any<Issue>()).Returns(ci =>
        {
            captured = ci.ArgAt<Issue>(0);
            return captured;
        });

        await _sut.UpdateIssueAsync(1, MakeUpdateRequest("Resolved"));

        captured!.ResolvedByUpn.Should().Be("resolver@test.com");
        captured.ResolvedDate.Should().NotBeNull();
    }

    [Fact]
    public async Task UpdateIssueAsync_ClearResolvedFields_WhenStatusChangedBackFromResolved()
    {
        var issue = MakeIssue(1, 10, IssueStatus.Resolved);
        issue.ResolvedByUpn = "resolver@test.com";
        issue.ResolvedDate = DateTime.UtcNow.AddDays(-1);
        _repo.GetByIdAsync(1).Returns(issue);
        _session.IsApplicationAdmin().Returns(true);

        Issue? captured = null;
        _repo.UpdateAsync(Arg.Any<Issue>()).Returns(ci =>
        {
            captured = ci.ArgAt<Issue>(0);
            return captured;
        });

        // Resolved → Open is a valid transition
        await _sut.UpdateIssueAsync(1, MakeUpdateRequest("Open"));

        captured!.ResolvedByUpn.Should().BeNull();
        captured.ResolvedDate.Should().BeNull();
    }

    [Fact]
    public async Task UpdateIssueAsync_DbConcurrencyException_ThrowsConcurrencyConflictException()
    {
        var issue = MakeIssue(1, 10, IssueStatus.Open);
        _repo.GetByIdAsync(1).Returns(issue);
        _session.IsApplicationAdmin().Returns(true);
        _repo.UpdateAsync(Arg.Any<Issue>()).Returns(
            Task.FromException<Issue>(
                new DbUpdateConcurrencyException("Concurrency error", new List<IUpdateEntry>())));

        Func<Task> act = () => _sut.UpdateIssueAsync(1, MakeUpdateRequest("InProgress"));

        await act.Should().ThrowAsync<ConcurrencyConflictException>();
    }

    // ── PatchIssueStatusAsync ───────────────────────────────────────────────────────────────

    [Fact]
    public async Task PatchIssueStatusAsync_ValidTransition_UpdatesStatus()
    {
        var issue = MakeIssue(1, 10, IssueStatus.Open);
        _repo.GetByIdAsync(1).Returns(issue);
        _session.IsApplicationAdmin().Returns(true);
        _session.UserUpn.Returns("user@test.com");

        Issue? captured = null;
        _repo.UpdateAsync(Arg.Any<Issue>()).Returns(ci =>
        {
            captured = ci.ArgAt<Issue>(0);
            return captured;
        });

        await _sut.PatchIssueStatusAsync(1, new PatchIssueStatusRequest("InProgress", Guid.NewGuid().ToByteArray()));

        captured!.Status.Should().Be(IssueStatus.InProgress);
    }
}
