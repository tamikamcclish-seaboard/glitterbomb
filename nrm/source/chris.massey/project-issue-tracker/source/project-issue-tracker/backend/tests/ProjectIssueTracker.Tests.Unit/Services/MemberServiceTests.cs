using FluentAssertions;
using NSubstitute;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Services;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Tests.Unit.Services;

public class MemberServiceTests
{
    private readonly IProjectMemberRepository _repo;
    private readonly ISessionContext _session;
    private readonly MemberService _sut;

    public MemberServiceTests()
    {
        _repo = Substitute.For<IProjectMemberRepository>();
        _session = Substitute.For<ISessionContext>();
        _sut = new MemberService(_repo, _session);
    }

    private static ProjectMember MakeMember(int id = 1, int projectId = 5) => new()
    {
        Id = id,
        ProjectId = projectId,
        UserUpn = "user@test.com",
        DisplayName = "Test User",
        Role = "Member",
        AddedByUpn = "admin@test.com",
        AddedDate = DateTime.UtcNow,
        IsActive = true,
    };

    [Fact]
    public async Task GetMembersAsync_NoReadAccess_ThrowsUnauthorizedAccessException()
    {
        _session.IsApplicationAdmin().Returns(false);
        _session.CanReadProject(5).Returns(false);

        Func<Task> act = () => _sut.GetMembersAsync(5);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
        await _repo.DidNotReceive().GetByProjectAsync(Arg.Any<int>(), Arg.Any<bool>());
    }

    [Fact]
    public async Task GetMembersAsync_WithAdminAccess_ReturnsList()
    {
        _session.IsApplicationAdmin().Returns(true);
        var members = new List<ProjectMember> { MakeMember(1, 5), MakeMember(2, 5) };
        _repo.GetByProjectAsync(5, true).Returns(members);

        var result = await _sut.GetMembersAsync(5);

        result.Should().HaveCount(2);
    }

    [Fact]
    public async Task AddMemberAsync_NotAdminOnProject_ThrowsUnauthorizedAccessException()
    {
        _session.IsAdminOnProject(5).Returns(false);
        var request = new AddMemberRequest("user@test.com", "User", "Member", []);

        Func<Task> act = () => _sut.AddMemberAsync(5, request);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
        await _repo.DidNotReceive().CreateAsync(Arg.Any<ProjectMember>());
    }

    [Fact]
    public async Task AddMemberAsync_InvalidRole_ThrowsArgumentException()
    {
        _session.IsAdminOnProject(5).Returns(true);
        var request = new AddMemberRequest("user@test.com", "User", "InvalidRole", []);

        Func<Task> act = () => _sut.AddMemberAsync(5, request);

        await act.Should().ThrowAsync<ArgumentException>();
        await _repo.DidNotReceive().CreateAsync(Arg.Any<ProjectMember>());
    }

    [Fact]
    public async Task AddMemberAsync_Valid_ReturnsMember()
    {
        _session.IsAdminOnProject(5).Returns(true);
        _session.UserUpn.Returns("admin@test.com");
        var request = new AddMemberRequest("user@test.com", "New User", "Member", []);
        var created = MakeMember(10, 5);
        created.UserUpn = "user@test.com";
        created.DisplayName = "New User";
        _repo.CreateAsync(Arg.Any<ProjectMember>()).Returns(created);

        var result = await _sut.AddMemberAsync(5, request);

        result.Should().NotBeNull();
        result.UserUpn.Should().Be("user@test.com");
        await _repo.Received(1).CreateAsync(Arg.Any<ProjectMember>());
    }

    [Fact]
    public async Task RemoveMemberAsync_SetsIsActiveFalse()
    {
        var member = MakeMember(1, 5);
        member.IsActive = true;
        _session.IsAdminOnProject(5).Returns(true);
        _repo.GetByIdAsync(1).Returns(member);
        _repo.UpdateAsync(Arg.Any<ProjectMember>()).Returns(x => x.Arg<ProjectMember>());

        await _sut.RemoveMemberAsync(5, 1);

        await _repo.Received(1).UpdateAsync(Arg.Is<ProjectMember>(m => !m.IsActive));
    }

    [Fact]
    public async Task RemoveMemberAsync_NotAdminOnProject_ThrowsUnauthorizedAccessException()
    {
        _session.IsAdminOnProject(5).Returns(false);

        Func<Task> act = () => _sut.RemoveMemberAsync(5, 1);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
        await _repo.DidNotReceive().UpdateAsync(Arg.Any<ProjectMember>());
    }
}
