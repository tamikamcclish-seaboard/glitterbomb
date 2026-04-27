using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ProjectIssueTracker.Core.DTOs;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Services;
using ProjectIssueTracker.Core.Session;

namespace ProjectIssueTracker.Api.Controllers;

[ApiController]
[Route("api/projects/{projectId:int}/issues/{issueId:int}/attachments")]
[Authorize]
public class AttachmentsController : ControllerBase
{
    private readonly IAttachmentService _attachmentService;
    private readonly IAttachmentRepository _attachmentRepo;
    private readonly ISessionContext _session;

    public AttachmentsController(
        IAttachmentService attachmentService,
        IAttachmentRepository attachmentRepo,
        ISessionContext session)
    {
        _attachmentService = attachmentService;
        _attachmentRepo = attachmentRepo;
        _session = session;
    }

    /// <summary>GET /api/projects/{projectId}/issues/{issueId}/attachments — returns all attachments for an issue.</summary>
    [HttpGet]
    public async Task<IActionResult> GetAttachments(int projectId, int issueId)
    {
        var attachments = await _attachmentRepo.GetByIssueAsync(issueId);
        return Ok(attachments.Select(ToDto).ToList());
    }

    /// <summary>POST /api/projects/{projectId}/issues/{issueId}/attachments — uploads an attachment.</summary>
    [HttpPost]
    public async Task<IActionResult> UploadAttachment(
        int projectId,
        int issueId,
        IFormFile file,
        [FromQuery] bool isResolutionAttachment = false)
    {
        if (_session.ActiveRole == SessionConstants.Viewer)
            return StatusCode(403, new { error = "Viewers cannot upload attachments." });

        try
        {
            var attachment = await _attachmentService.UploadAsync(
                projectId, issueId, file, isResolutionAttachment, _session.UserUpn);
            return StatusCode(StatusCodes.Status201Created, ToDto(attachment));
        }
        catch (FileSizeExceededException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>GET /api/projects/{projectId}/issues/{issueId}/attachments/{attachmentId}/download — downloads an attachment.</summary>
    [HttpGet("{attachmentId:int}/download")]
    public async Task<IActionResult> DownloadAttachment(int projectId, int issueId, int attachmentId)
    {
        try
        {
            var (stream, mimeType, fileName) = await _attachmentService.DownloadAsync(attachmentId, projectId);
            return File(stream, mimeType, fileName);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, new { error = ex.Message });
        }
        catch (FileNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
    }

    /// <summary>DELETE /api/projects/{projectId}/issues/{issueId}/attachments/{attachmentId} — deletes an attachment.</summary>
    [HttpDelete("{attachmentId:int}")]
    public async Task<IActionResult> DeleteAttachment(int projectId, int issueId, int attachmentId)
    {
        try
        {
            await _attachmentService.DeleteAsync(attachmentId, projectId);
            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, new { error = ex.Message });
        }
    }

    private static AttachmentDto ToDto(Attachment a) => new()
    {
        Id = a.Id,
        OriginalFilename = a.OriginalFilename,
        MimeType = a.MimeType,
        FileSizeBytes = a.FileSizeBytes,
        AttachmentType = a.AttachmentType.ToString(),
        IsResolutionAttachment = a.IsResolutionAttachment,
        UploadedByUpn = a.UploadedByUpn,
        UploadedDate = a.UploadedDate
    };
}
