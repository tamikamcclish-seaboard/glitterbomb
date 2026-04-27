using Microsoft.AspNetCore.Http;
using ProjectIssueTracker.Core.Entities;

namespace ProjectIssueTracker.Core.Services;

public interface IAttachmentService
{
    Task<Attachment> UploadAsync(int projectId, int issueId, IFormFile file, bool isResolutionAttachment, string uploaderUpn);
    Task<(Stream FileStream, string MimeType, string FileName)> DownloadAsync(int attachmentId, int projectId);
    Task DeleteAsync(int attachmentId, int projectId);
}
