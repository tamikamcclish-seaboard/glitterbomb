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

public class ProjectServiceTests
{
    private readonly IProjectRepository _repo;
    private readonly ISessionContext _session;
    private readonly ProjectService _sut;

    public ProjectServiceTests()
    {
        _repo = Substitute.For<IProjectRepository>();
        _session = Substitute.For<ISessionContext>();
        _sut = new ProjectService(_repo, _session);
    }

    private static Project MakeProject(int id = 1, string code = "PROJ01") => new()
    {
        Id = id,
        ProjectCode = code,
        Name = "Test Project",
        Status = ProjectStatus.Active,
        CreatedByUpn = "admin@test.com",
        CreatedDate = DateTime.UtcNow,
    };

    [Fact]
    public async Task GetProjectsAsync_Admin_ReturnsAllProjects()
    {
        _session.UserUpn.Returns("admin@test.com");
        _session.IsApplicationAdmin().Returns(true);
        var projects = new List<Project> { MakeProject(1, "P1"), MakeProject(2, "P2") };
        _repo.GetAllAsync("admin@test.com", true).Returns(projects);

        var result = await _sut.GetProjectsAsync();

        result.Should().HaveCount(2);
        await _repo.Received(1).GetAllAsync("admin@test.com", true);
    }

    [Fact]
    public async Task GetProjectsAsync_NonAdmin_ReturnsMemberProjects()
    {
        _session.UserUpn.Returns("user@test.com");
        _session.IsApplicationAdmin().Returns(false);
        var projects = new List<Project> { MakeProject(1, "P1") };
        _repo.GetAllAsync("user@test.com", false).Returns(projects);

        var result = await _sut.GetProjectsAsync();

        result.Should().HaveCount(1);
        await _repo.Received(1).GetAllAsync("user@test.com", false);
    }

    [Fact]
    public async Task GetProjectByIdAsync_NotFound_ThrowsEntityNotFoundException()
    {
        _repo.GetByIdAsync(99).Returns((Project?)null);

        Func<Task> act = () => _sut.GetProjectByIdAsync(99);

        await act.Should().ThrowAsync<EntityNotFoundException>();
    }

    [Fact]
    public async Task GetProjectByIdAsync_NoAccess_ThrowsUnauthorizedAccessException()
    {
        var project = MakeProject(1);
        _repo.GetByIdAsync(1).Returns(project);
        _session.IsApplicationAdmin().Returns(false);
        _session.CanReadProject(1).Returns(false);

        Func<Task> act = () => _sut.GetProjectByIdAsync(1);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task GetProjectByIdAsync_HasAccess_ReturnsMappedDto()
    {
        var project = MakeProject(1, "P001");
        _repo.GetByIdAsync(1).Returns(project);
        _session.IsApplicationAdmin().Returns(true);

        var result = await _sut.GetProjectByIdAsync(1);

        result.Should().NotBeNull();
        result.Id.Should().Be(1);
        result.ProjectCode.Should().Be("P001");
    }

    [Fact]
    public async Task CreateProjectAsync_NonAdmin_ThrowsUnauthorizedAccessException()
    {
        _session.IsApplicationAdmin().Returns(false);
        var request = new CreateProjectRequest("CODE", "Name", null, "Active", null, null, null);

        Func<Task> act = () => _sut.CreateProjectAsync(request);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
        await _repo.DidNotReceive().CreateAsync(Arg.Any<Project>());
    }

    [Fact]
    public async Task CreateProjectAsync_InvalidStatus_ThrowsArgumentException()
    {
        _session.IsApplicationAdmin().Returns(true);
        var request = new CreateProjectRequest("CODE", "Name", null, "BadValue", null, null, null);

        Func<Task> act = () => _sut.CreateProjectAsync(request);

        await act.Should().ThrowAsync<ArgumentException>();
    }

    [Fact]
    public async Task CreateProjectAsync_Valid_ReturnsDto()
    {
        _session.IsApplicationAdmin().Returns(true);
        _session.UserUpn.Returns("admin@test.com");
        var request = new CreateProjectRequest("PROJ", "Project Name", null, "Active", null, null, null);
        var created = MakeProject(5, "PROJ");
        created.Name = "Project Name";
        _repo.CreateAsync(Arg.Any<Project>()).Returns(created);

        var result = await _sut.CreateProjectAsync(request);

        result.Should().NotBeNull();
        result.ProjectCode.Should().Be("PROJ");
        await _repo.Received(1).CreateAsync(Arg.Any<Project>());
    }

    [Fact]
    public async Task UpdateProjectAsync_NonAdminOnProject_ThrowsUnauthorizedAccessException()
    {
        var project = MakeProject(1);
        _repo.GetByIdAsync(1).Returns(project);
        _session.IsAdminOnProject(1).Returns(false);
        var request = new UpdateProjectRequest("Name", null, "Active", null, null, null);

        Func<Task> act = () => _sut.UpdateProjectAsync(1, request);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task PatchProjectStatusAsync_ValidStatus_UpdatesAndReturns()
    {
        var project = MakeProject(1);
        _repo.GetByIdAsync(1).Returns(project);
        _session.IsAdminOnProject(1).Returns(true);
        _repo.UpdateAsync(Arg.Any<Project>()).Returns(x => x.Arg<Project>());

        var result = await _sut.PatchProjectStatusAsync(1, "OnHold");

        result.Should().NotBeNull();
        result.Status.Should().Be("OnHold");
        await _repo.Received(1).UpdateAsync(Arg.Is<Project>(p => p.Status == ProjectStatus.OnHold));
    }
}
