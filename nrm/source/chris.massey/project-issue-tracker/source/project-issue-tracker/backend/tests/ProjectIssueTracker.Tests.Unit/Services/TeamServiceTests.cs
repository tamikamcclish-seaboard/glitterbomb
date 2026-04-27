using FluentAssertions;
using NSubstitute;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Services;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Tests.Unit.Services;

public class TeamServiceTests
{
    private readonly ITeamRepository _repo;
    private readonly ISessionContext _session;
    private readonly TeamService _sut;

    public TeamServiceTests()
    {
        _repo = Substitute.For<ITeamRepository>();
        _session = Substitute.For<ISessionContext>();
        _sut = new TeamService(_repo, _session);
    }

    private static Team MakeTeam(int id = 1, string name = "Dev Team", bool isActive = true) => new()
    {
        Id = id,
        Name = name,
        Description = "A team",
        IsActive = isActive,
        CreatedByUpn = "admin@test.com",
        CreatedDate = DateTime.UtcNow,
    };

    [Fact]
    public async Task GetTeamsAsync_ReturnsAll()
    {
        var teams = new List<Team> { MakeTeam(1, "Team A"), MakeTeam(2, "Team B") };
        _repo.GetAllAsync(false).Returns(teams);

        var result = await _sut.GetTeamsAsync();

        result.Should().HaveCount(2);
    }

    [Fact]
    public async Task GetTeamByIdAsync_NotFound_ThrowsEntityNotFoundException()
    {
        _repo.GetByIdAsync(99).Returns((Team?)null);

        Func<Task> act = () => _sut.GetTeamByIdAsync(99);

        await act.Should().ThrowAsync<EntityNotFoundException>();
    }

    [Fact]
    public async Task GetTeamByIdAsync_Found_ReturnsDto()
    {
        var team = MakeTeam(1, "Dev Team");
        _repo.GetByIdAsync(1).Returns(team);

        var result = await _sut.GetTeamByIdAsync(1);

        result.Should().NotBeNull();
        result.Id.Should().Be(1);
        result.Name.Should().Be("Dev Team");
    }

    [Fact]
    public async Task CreateTeamAsync_NotAdmin_ThrowsUnauthorizedAccessException()
    {
        _session.IsApplicationAdmin().Returns(false);
        var request = new CreateTeamRequest("DevOps", null);

        Func<Task> act = () => _sut.CreateTeamAsync(request);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
        await _repo.DidNotReceive().CreateAsync(Arg.Any<Team>());
    }

    [Fact]
    public async Task CreateTeamAsync_Valid_Returns201Shape()
    {
        _session.IsApplicationAdmin().Returns(true);
        _session.UserUpn.Returns("admin@test.com");
        var request = new CreateTeamRequest("DevOps", "DevOps team");
        var created = MakeTeam(7, "DevOps");
        created.Description = "DevOps team";
        _repo.CreateAsync(Arg.Any<Team>()).Returns(created);

        var result = await _sut.CreateTeamAsync(request);

        result.Should().NotBeNull();
        result.Id.Should().Be(7);
        result.Name.Should().Be("DevOps");
        result.IsActive.Should().BeTrue();
        await _repo.Received(1).CreateAsync(Arg.Any<Team>());
    }

    [Fact]
    public async Task UpdateTeamAsync_NotFound_ThrowsEntityNotFoundException()
    {
        _repo.GetByIdAsync(99).Returns((Team?)null);
        var request = new UpdateTeamRequest("New Name", null);

        Func<Task> act = () => _sut.UpdateTeamAsync(99, request);

        await act.Should().ThrowAsync<EntityNotFoundException>();
    }

    [Fact]
    public async Task UpdateTeamAsync_NotAdmin_ThrowsUnauthorizedAccessException()
    {
        var team = MakeTeam(1);
        _repo.GetByIdAsync(1).Returns(team);
        _session.IsApplicationAdmin().Returns(false);
        var request = new UpdateTeamRequest("New Name", null);

        Func<Task> act = () => _sut.UpdateTeamAsync(1, request);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task PatchTeamStatusAsync_SetsIsActive()
    {
        var team = MakeTeam(1, isActive: true);
        _repo.GetByIdAsync(1).Returns(team);
        _session.IsApplicationAdmin().Returns(true);
        _repo.UpdateAsync(Arg.Any<Team>()).Returns(x => x.Arg<Team>());

        var result = await _sut.PatchTeamStatusAsync(1, false);

        result.IsActive.Should().BeFalse();
        await _repo.Received(1).UpdateAsync(Arg.Is<Team>(t => !t.IsActive));
    }
}
