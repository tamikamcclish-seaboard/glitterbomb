using FluentAssertions;
using NSubstitute;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Services;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Tests.Unit.Services;

public class CommentServiceTests
{
    private readonly IIssueCommentRepository _repo;
    private readonly ISessionContext _session;
    private readonly CommentService _sut;

    public CommentServiceTests()
    {
        _repo = Substitute.For<IIssueCommentRepository>();
        _session = Substitute.For<ISessionContext>();
        _sut = new CommentService(_repo, _session);
    }

    private static IssueComment MakeComment(int id = 1, int issueId = 10, string authorUpn = "user@test.com") => new()
    {
        Id = id,
        IssueId = issueId,
        AuthorUpn = authorUpn,
        CommentText = "Test comment",
        CreatedDate = DateTime.UtcNow,
    };

    [Fact]
    public async Task GetCommentsAsync_ReturnsMappedList()
    {
        var comments = new List<IssueComment>
        {
            MakeComment(1, 10),
            MakeComment(2, 10),
        };
        _repo.GetByIssueAsync(10).Returns(comments);

        var result = await _sut.GetCommentsAsync(10);

        result.Should().HaveCount(2);
        result[0].Id.Should().Be(1);
        result[0].IssueId.Should().Be(10);
        result[0].AuthorUpn.Should().Be("user@test.com");
        result[0].Body.Should().Be("Test comment");
        result[1].Id.Should().Be(2);
    }

    [Fact]
    public async Task AddCommentAsync_SetsAuthorUpnFromSession()
    {
        _session.UserUpn.Returns("author@test.com");
        var request = new AddCommentRequest("Hello world");

        _repo.CreateAsync(Arg.Any<IssueComment>()).Returns(ci => ci.ArgAt<IssueComment>(0));

        var result = await _sut.AddCommentAsync(10, request);

        result.AuthorUpn.Should().Be("author@test.com");
        result.IssueId.Should().Be(10);
        result.Body.Should().Be("Hello world");
        await _repo.Received(1).CreateAsync(Arg.Is<IssueComment>(c =>
            c.AuthorUpn == "author@test.com" &&
            c.IssueId == 10 &&
            c.CommentText == "Hello world"));
    }
}
