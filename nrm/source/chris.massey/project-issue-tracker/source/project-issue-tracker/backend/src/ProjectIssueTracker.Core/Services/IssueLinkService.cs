using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Core.Services;

public class IssueLinkService
{
    private static readonly HashSet<string> ValidRequestLinkTypes =
        new(StringComparer.OrdinalIgnoreCase) { "Blocks", "IsBlockedBy", "Relates" };

    private readonly IIssueLinkRepository _repo;
    private readonly ISessionContext _session;

    public IssueLinkService(IIssueLinkRepository repo, ISessionContext session)
    {
        _repo = repo;
        _session = session;
    }

    public async Task<List<IssueLinkDto>> GetLinksAsync(int issueId)
    {
        var links = await _repo.GetByIssueAsync(issueId);
        return links.Select(l => ToDto(l, issueId)).ToList();
    }

    public async Task<IssueLinkDto> AddLinkAsync(int sourceIssueId, AddLinkRequest request)
    {
        if (_session.ActiveRole == SessionConstants.Viewer)
            throw new UnauthorizedAccessException("Viewers cannot add issue links.");

        if (!ValidRequestLinkTypes.Contains(request.LinkType))
            throw new ArgumentException($"Invalid link type: '{request.LinkType}'. Valid values are Blocks, IsBlockedBy, Relates.");

        // Normalise "IsBlockedBy": store as "Blocks" with source and target swapped
        // Example: sourceIssue IsBlockedBy targetIssue → targetIssue Blocks sourceIssue
        int storedSource;
        int storedTarget;
        string storedType;

        if (string.Equals(request.LinkType, "IsBlockedBy", StringComparison.OrdinalIgnoreCase))
        {
            storedSource = request.TargetIssueId;
            storedTarget = sourceIssueId;
            storedType = "Blocks";
        }
        else
        {
            storedSource = sourceIssueId;
            storedTarget = request.TargetIssueId;
            storedType = request.LinkType;
        }

        var link = new IssueLink
        {
            SourceIssueId = storedSource,
            TargetIssueId = storedTarget,
            LinkType = storedType,
            CreatedByUpn = _session.UserUpn,
            CreatedDate = DateTime.UtcNow
        };

        var created = await _repo.CreateAsync(link);
        return ToDto(created, sourceIssueId);
    }

    public async Task DeleteLinkAsync(int linkId)
    {
        if (_session.ActiveRole == SessionConstants.Viewer)
            throw new UnauthorizedAccessException("Viewers cannot delete issue links.");

        var link = await _repo.GetByIdAsync(linkId);
        if (link is null)
            throw new EntityNotFoundException($"Issue link {linkId} not found.");

        await _repo.DeleteAsync(link);
    }

    /// <summary>
    /// Computes the effective LinkType from <paramref name="perspectiveIssueId"/>'s point of view.
    /// If the issue is the TARGET of a "Blocks" link, the effective type is "IsBlockedBy".
    /// All other combinations (source of "Blocks", either side of "Relates") return the stored type.
    /// </summary>
    private static IssueLinkDto ToDto(IssueLink link, int perspectiveIssueId)
    {
        var effectiveType = link.TargetIssueId == perspectiveIssueId
            && string.Equals(link.LinkType, "Blocks", StringComparison.OrdinalIgnoreCase)
                ? "IsBlockedBy"
                : link.LinkType;

        return new IssueLinkDto(link.Id, link.SourceIssueId, link.TargetIssueId, effectiveType);
    }
}
