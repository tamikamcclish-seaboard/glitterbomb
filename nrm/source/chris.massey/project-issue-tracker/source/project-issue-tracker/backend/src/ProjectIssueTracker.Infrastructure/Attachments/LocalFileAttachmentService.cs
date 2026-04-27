using MimeDetective;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Core.Services;

namespace ProjectIssueTracker.Infrastructure.Attachments;

public class LocalFileAttachmentService : IAttachmentService
{
    private readonly IAttachmentRepository _attachmentRepo;
    private readonly IIssueRepository _issueRepo;
    private readonly LocalAttachmentOptions _options;

    private static readonly long MaxSingleFileSizeBytes = 25L * 1024 * 1024;
    private static readonly long MaxPerIssueSizeBytes = 100L * 1024 * 1024;

    private static readonly ContentInspector _inspector = new ContentInspectorBuilder()
    {
        Definitions = MimeDetective.Definitions.Default.All()
    }.Build();

    public LocalFileAttachmentService(
        IAttachmentRepository attachmentRepo,
        IIssueRepository issueRepo,
        IOptions<LocalAttachmentOptions> options)
    {
        _attachmentRepo = attachmentRepo;
        _issueRepo = issueRepo;
        _options = options.Value;
    }

    public async Task<Attachment> UploadAsync(
        int projectId,
        int issueId,
        IFormFile file,
        bool isResolutionAttachment,
        string uploaderUpn)
    {
        if (file.Length > MaxSingleFileSizeBytes)
            throw new FileSizeExceededException($"File exceeds 25 MB limit ({file.Length} bytes).");

        var currentTotal = await _attachmentRepo.GetTotalSizeByIssueAsync(issueId);
        if (currentTotal + file.Length > MaxPerIssueSizeBytes)
            throw new FileSizeExceededException("Adding this file would exceed the 100 MB per-issue limit.");

        var safeFilename = Path.GetFileName(file.FileName);

        string mimeType;
        using (var sampleStream = file.OpenReadStream())
        {
            var bytes = new byte[8192];
            var read = await sampleStream.ReadAsync(bytes, 0, bytes.Length);
            var results = _inspector.Inspect(bytes.Take(read).ToArray());
            mimeType = results.ByMimeType().FirstOrDefault()?.MimeType ?? file.ContentType;
        }

        var ext = Path.GetExtension(safeFilename).ToLowerInvariant();
        var attachmentType = ext is ".eml" or ".msg" ? AttachmentType.Email : AttachmentType.File;

        var dir = Path.Combine(_options.BasePath, projectId.ToString(), issueId.ToString());
        Directory.CreateDirectory(dir);
        var storedName = $"{Guid.NewGuid()}_{safeFilename}";
        var storagePath = Path.Combine(dir, storedName);

        using (var fs = new FileStream(storagePath, FileMode.Create, FileAccess.Write))
        {
            await file.CopyToAsync(fs);
        }

        var attachment = new Attachment
        {
            IssueId = issueId,
            OriginalFilename = safeFilename,
            StoragePath = storagePath,
            MimeType = mimeType,
            FileSizeBytes = file.Length,
            AttachmentType = attachmentType,
            IsResolutionAttachment = isResolutionAttachment,
            UploadedByUpn = uploaderUpn,
            UploadedDate = DateTime.UtcNow
        };

        return await _attachmentRepo.CreateAsync(attachment);
    }

    public async Task<(Stream FileStream, string MimeType, string FileName)> DownloadAsync(
        int attachmentId,
        int projectId)
    {
        var attachment = await _attachmentRepo.GetByIdAsync(attachmentId)
            ?? throw new KeyNotFoundException($"Attachment {attachmentId} not found.");

        var issue = await _issueRepo.GetByIdAsync(attachment.IssueId)
            ?? throw new KeyNotFoundException($"Issue {attachment.IssueId} not found.");
        if (issue.ProjectId != projectId)
            throw new UnauthorizedAccessException("Attachment does not belong to this project.");

        if (!File.Exists(attachment.StoragePath))
            throw new FileNotFoundException("Attachment file not found on disk.", attachment.StoragePath);

        var stream = new FileStream(
            attachment.StoragePath,
            FileMode.Open,
            FileAccess.Read,
            FileShare.Read);

        return (stream, attachment.MimeType, attachment.OriginalFilename);
    }

    public async Task DeleteAsync(int attachmentId, int projectId)
    {
        var attachment = await _attachmentRepo.GetByIdAsync(attachmentId)
            ?? throw new KeyNotFoundException($"Attachment {attachmentId} not found.");

        var issue = await _issueRepo.GetByIdAsync(attachment.IssueId)
            ?? throw new KeyNotFoundException($"Issue {attachment.IssueId} not found.");
        if (issue.ProjectId != projectId)
            throw new UnauthorizedAccessException("Attachment does not belong to this project.");

        if (File.Exists(attachment.StoragePath))
            File.Delete(attachment.StoragePath);

        await _attachmentRepo.DeleteAsync(attachmentId);
    }
}
