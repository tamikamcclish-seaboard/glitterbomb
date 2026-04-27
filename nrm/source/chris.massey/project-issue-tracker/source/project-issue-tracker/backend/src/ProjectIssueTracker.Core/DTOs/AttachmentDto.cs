namespace ProjectIssueTracker.Core.DTOs;

public class AttachmentDto
{
    public int Id { get; set; }
    public string OriginalFilename { get; set; } = string.Empty;
    public string MimeType { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }
    public string AttachmentType { get; set; } = string.Empty;
    public bool IsResolutionAttachment { get; set; }
    public string UploadedByUpn { get; set; } = string.Empty;
    public DateTime UploadedDate { get; set; }
}
