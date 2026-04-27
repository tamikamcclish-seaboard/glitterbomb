using ProjectIssueTracker.Core.Enums;

namespace ProjectIssueTracker.Core.Entities;

public class Attachment
{
    public int Id { get; set; }
    public int IssueId { get; set; }
    public string OriginalFilename { get; set; } = string.Empty;
    public string StoragePath { get; set; } = string.Empty;
    public string MimeType { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }
    public AttachmentType AttachmentType { get; set; } = AttachmentType.File;
    public bool IsResolutionAttachment { get; set; } = false;
    public string UploadedByUpn { get; set; } = string.Empty;
    public DateTime UploadedDate { get; set; }

    // Navigation
    public Issue Issue { get; set; } = null!;
}
