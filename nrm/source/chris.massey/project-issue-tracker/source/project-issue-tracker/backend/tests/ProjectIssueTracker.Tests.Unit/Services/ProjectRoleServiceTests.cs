using FluentAssertions;
using NSubstitute;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Services;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Tests.Unit.Services;

public class ProjectRoleServiceTests
{
    private readonly IProjectRoleRepository _repo;
    private readonly ISessionContext _session;
    private readonly ProjectRoleService _sut;

    public ProjectRoleServiceTests()
    {
        _repo = Substitute.For<IProjectRoleRepository>();
        _session = Substitute.For<ISessionContext>();
        _sut = new ProjectRoleService(_repo, _session);
    }

    private static ProjectRole MakeRole(int id = 1, string name = "Developer", bool isActive = true) => new()
    {
        Id = id,
        Name = name,
        Description = "A role",
        IsActive = isActive,
        CreatedByUpn = "admin@test.com",
        CreatedDate = DateTime.UtcNow,
    };

    [Fact]
    public async Task GetProjectRolesAsync_ReturnsAll()
    {
        var roles = new List<ProjectRole> { MakeRole(1, "Dev"), MakeRole(2, "QA") };
        _repo.GetAllAsync(false).Returns(roles);

        var result = await _sut.GetProjectRolesAsync();

        result.Should().HaveCount(2);
    }

    [Fact]
    public async Task GetProjectRoleByIdAsync_NotFound_ThrowsEntityNotFoundException()
    {
        _repo.GetByIdAsync(99).Returns((ProjectRole?)null);

        Func<Task> act = () => _sut.GetProjectRoleByIdAsync(99);

        await act.Should().ThrowAsync<EntityNotFoundException>();
    }

    [Fact]
    public async Task GetProjectRoleByIdAsync_Found_ReturnsDto()
    {
        var role = MakeRole(1, "Developer");
        _repo.GetByIdAsync(1).Returns(role);

        var result = await _sut.GetProjectRoleByIdAsync(1);

        result.Should().NotBeNull();
        result.Id.Should().Be(1);
        result.Name.Should().Be("Developer");
    }

    [Fact]
    public async Task CreateProjectRoleAsync_NotAdmin_ThrowsUnauthorizedAccessException()
    {
        _session.IsApplicationAdmin().Returns(false);
        var request = new CreateProjectRoleRequest("Dev", null);

        Func<Task> act = () => _sut.CreateProjectRoleAsync(request);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
        await _repo.DidNotReceive().CreateAsync(Arg.Any<ProjectRole>());
    }

    [Fact]
    public async Task CreateProjectRoleAsync_Valid_ReturnsDto()
    {
        _session.IsApplicationAdmin().Returns(true);
        _session.UserUpn.Returns("admin@test.com");
        var request = new CreateProjectRoleRequest("QA Engineer", "Quality assurance");
        var created = MakeRole(3, "QA Engineer");
        _repo.CreateAsync(Arg.Any<ProjectRole>()).Returns(created);

        var result = await _sut.CreateProjectRoleAsync(request);

        result.Should().NotBeNull();
        result.Id.Should().Be(3);
        result.Name.Should().Be("QA Engineer");
        result.IsActive.Should().BeTrue();
    }

    [Fact]
    public async Task UpdateProjectRoleAsync_NotFound_ThrowsEntityNotFoundException()
    {
        _repo.GetByIdAsync(99).Returns((ProjectRole?)null);
        var request = new UpdateProjectRoleRequest("New Name", null);

        Func<Task> act = () => _sut.UpdateProjectRoleAsync(99, request);

        await act.Should().ThrowAsync<EntityNotFoundException>();
    }

    [Fact]
    public async Task UpdateProjectRoleAsync_NotAdmin_ThrowsUnauthorizedAccessException()
    {
        var role = MakeRole(1);
        _repo.GetByIdAsync(1).Returns(role);
        _session.IsApplicationAdmin().Returns(false);
        var request = new UpdateProjectRoleRequest("New Name", null);

        Func<Task> act = () => _sut.UpdateProjectRoleAsync(1, request);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task PatchProjectRoleStatusAsync_SetsIsActive()
    {
        var role = MakeRole(1, isActive: true);
        _repo.GetByIdAsync(1).Returns(role);
        _session.IsApplicationAdmin().Returns(true);
        _repo.UpdateAsync(Arg.Any<ProjectRole>()).Returns(x => x.Arg<ProjectRole>());

        var result = await _sut.PatchProjectRoleStatusAsync(1, false);

        result.IsActive.Should().BeFalse();
        await _repo.Received(1).UpdateAsync(Arg.Is<ProjectRole>(r => !r.IsActive));
    }
}
