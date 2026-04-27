namespace ProjectIssueTracker.Infrastructure.Attachments;

public class LocalAttachmentOptions
{
    public const string SectionName = "LocalAttachment";
    public string BasePath { get; set; } = "attachments";
}
