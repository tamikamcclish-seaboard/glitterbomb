using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;
using NSubstitute;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Core.Exceptions;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Infrastructure.Attachments;

namespace ProjectIssueTracker.Tests.Unit.Services;

public class AttachmentServiceTests : IDisposable
{
    private readonly IAttachmentRepository _attachmentRepo;
    private readonly IIssueRepository _issueRepo;
    private readonly string _tempDir;
    private readonly LocalFileAttachmentService _sut;

    public AttachmentServiceTests()
    {
        _attachmentRepo = Substitute.For<IAttachmentRepository>();
        _issueRepo = Substitute.For<IIssueRepository>();

        _tempDir = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString());
        Directory.CreateDirectory(_tempDir);

        var options = Options.Create(new LocalAttachmentOptions { BasePath = _tempDir });
        _sut = new LocalFileAttachmentService(_attachmentRepo, _issueRepo, options);
    }

    public void Dispose()
    {
        if (Directory.Exists(_tempDir))
            Directory.Delete(_tempDir, recursive: true);
    }

    // ── Helpers ─────────────────────────────────────────────────────────────────────────

    private static IFormFile MakeFile(string fileName, long sizeBytes, string contentType = "application/octet-stream")
    {
        var stream = new MemoryStream(new byte[sizeBytes]);
        return new FormFile(stream, 0, sizeBytes, "file", fileName)
        {
            Headers = new HeaderDictionary(),
            ContentType = contentType,
        };
    }

    private static Attachment MakeStoredAttachment(int id, int issueId, string storagePath) => new()
    {
        Id = id,
        IssueId = issueId,
        OriginalFilename = "file.txt",
        StoragePath = storagePath,
        MimeType = "text/plain",
        FileSizeBytes = 10,
        AttachmentType = AttachmentType.File,
        IsResolutionAttachment = false,
        UploadedByUpn = "uploader@test.com",
        UploadedDate = DateTime.UtcNow,
    };

    // ── Upload ───────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Upload_FileSizeExceeds25MB_ThrowsFileSizeExceededException()
    {
        var oversizedFile = MakeFile("big.txt", 26L * 1024 * 1024);

        Func<Task> act = () => _sut.UploadAsync(1, 1, oversizedFile, false, "user@test.com");

        await act.Should().ThrowAsync<FileSizeExceededException>()
            .WithMessage("*25 MB*");
    }

    [Fact]
    public async Task Upload_TotalSizeExceeds100MB_ThrowsFileSizeExceededException()
    {
        // Current total is 99 MB; uploading 2 MB pushes past 100 MB
        _attachmentRepo.GetTotalSizeByIssueAsync(1).Returns(99L * 1024 * 1024);
        var file = MakeFile("doc.txt", 2L * 1024 * 1024);

        Func<Task> act = () => _sut.UploadAsync(1, 1, file, false, "user@test.com");

        await act.Should().ThrowAsync<FileSizeExceededException>()
            .WithMessage("*100 MB*");
    }

    [Fact]
    public async Task Upload_EmlExtension_SetsAttachmentTypeEmail()
    {
        _attachmentRepo.GetTotalSizeByIssueAsync(1).Returns(0L);

        var savedAttachment = new Attachment { Id = 5, IssueId = 1, AttachmentType = AttachmentType.Email };
        _attachmentRepo.CreateAsync(Arg.Is<Attachment>(a => a.AttachmentType == AttachmentType.Email))
            .Returns(savedAttachment);

        var file = MakeFile("message.eml", 1024);
        var result = await _sut.UploadAsync(1, 1, file, false, "user@test.com");

        result.AttachmentType.Should().Be(AttachmentType.Email);
        await _attachmentRepo.Received(1).CreateAsync(Arg.Is<Attachment>(a => a.AttachmentType == AttachmentType.Email));
    }

    [Fact]
    public async Task Upload_MsgExtension_SetsAttachmentTypeEmail()
    {
        _attachmentRepo.GetTotalSizeByIssueAsync(1).Returns(0L);

        var savedAttachment = new Attachment { Id = 6, IssueId = 1, AttachmentType = AttachmentType.Email };
        _attachmentRepo.CreateAsync(Arg.Is<Attachment>(a => a.AttachmentType == AttachmentType.Email))
            .Returns(savedAttachment);

        var file = MakeFile("outlook.msg", 2048);
        var result = await _sut.UploadAsync(1, 1, file, false, "user@test.com");

        result.AttachmentType.Should().Be(AttachmentType.Email);
    }

    [Fact]
    public async Task Upload_RegularFile_SetsAttachmentTypeFile()
    {
        _attachmentRepo.GetTotalSizeByIssueAsync(1).Returns(0L);

        var savedAttachment = new Attachment { Id = 7, IssueId = 1, AttachmentType = AttachmentType.File };
        _attachmentRepo.CreateAsync(Arg.Is<Attachment>(a => a.AttachmentType == AttachmentType.File))
            .Returns(savedAttachment);

        var file = MakeFile("notes.txt", 512, "text/plain");
        var result = await _sut.UploadAsync(1, 1, file, false, "user@test.com");

        result.AttachmentType.Should().Be(AttachmentType.File);
    }

    [Fact]
    public async Task Upload_SavesFileAndReturnsAttachment()
    {
        _attachmentRepo.GetTotalSizeByIssueAsync(1).Returns(0L);

        Attachment? capturedAttachment = null;
        _attachmentRepo.CreateAsync(Arg.Do<Attachment>(a => capturedAttachment = a))
            .Returns(callInfo =>
            {
                var a = callInfo.Arg<Attachment>();
                a.Id = 99;
                return a;
            });

        var file = MakeFile("report.pdf", 1024, "application/pdf");
        var result = await _sut.UploadAsync(1, 2, file, true, "uploader@test.com");

        result.Id.Should().Be(99);
        capturedAttachment.Should().NotBeNull();
        capturedAttachment!.OriginalFilename.Should().Be("report.pdf");
        capturedAttachment.IssueId.Should().Be(2);
        capturedAttachment.IsResolutionAttachment.Should().BeTrue();
        capturedAttachment.UploadedByUpn.Should().Be("uploader@test.com");
        File.Exists(capturedAttachment.StoragePath).Should().BeTrue();
    }

    // ── Download ──────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Download_AttachmentNotInProject_ThrowsUnauthorizedAccess()
    {
        var attachment = MakeStoredAttachment(10, issueId: 5, storagePath: "irrelevant");
        _attachmentRepo.GetByIdAsync(10).Returns(attachment);

        // Issue belongs to project 99, but we request from project 1
        var issue = new Issue { Id = 5, ProjectId = 99, IssueNumber = 1, Title = "T", RowVersion = [] };
        _issueRepo.GetByIdAsync(5).Returns(issue);

        Func<Task> act = () => _sut.DownloadAsync(10, projectId: 1);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }
}
