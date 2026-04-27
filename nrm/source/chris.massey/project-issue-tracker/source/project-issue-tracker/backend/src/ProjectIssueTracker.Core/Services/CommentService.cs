using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Core.Services;

public class CommentService
{
    private readonly IIssueCommentRepository _repo;
    private readonly ISessionContext _session;

    public CommentService(IIssueCommentRepository repo, ISessionContext session)
    {
        _repo = repo;
        _session = session;
    }

    public async Task<List<IssueCommentDto>> GetCommentsAsync(int issueId)
    {
        var comments = await _repo.GetByIssueAsync(issueId);
        return comments.Select(ToDto).ToList();
    }

    public async Task<IssueCommentDto> AddCommentAsync(int issueId, AddCommentRequest request)
    {
        if (_session.ActiveRole == SessionConstants.Viewer)
            throw new UnauthorizedAccessException("Viewers cannot add comments.");

        var comment = new IssueComment
        {
            IssueId = issueId,
            AuthorUpn = _session.UserUpn,
            CommentText = request.Body,
            CreatedDate = DateTime.UtcNow,
            IsSystemGenerated = false
        };

        var created = await _repo.CreateAsync(comment);
        return ToDto(created);
    }

    private static IssueCommentDto ToDto(IssueComment c) => new(
        c.Id,
        c.IssueId,
        c.AuthorUpn,
        AuthorDisplayName: null,   // Entity has no display-name field; resolved client-side
        c.CommentText,
        c.CreatedDate
    );
}