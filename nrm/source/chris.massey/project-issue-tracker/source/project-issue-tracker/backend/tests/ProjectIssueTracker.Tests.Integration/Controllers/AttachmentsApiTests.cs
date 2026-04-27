using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Core.Session;
using ProjectIssueTracker.Tests.Integration.Helpers;

namespace ProjectIssueTracker.Tests.Integration.Controllers;

public class AttachmentsApiTests : IDisposable
{
    private readonly ApiTestFactory _factory;
    private readonly int _projectId;
    private readonly int _issueId;

    public AttachmentsApiTests()
    {
        _factory = new ApiTestFactory();

        // Trigger factory initialization so migrations run before seeding
        _ = _factory.Server;

        // Seed a project and issue for all tests in this class
        using var db = _factory.CreateDbContext();

        var project = new Project
        {
            ProjectCode = "ATT01",
            Name = "Attachment Test Project",
            Status = ProjectStatus.Active,
            CreatedByUpn = "admin@test.com",
            CreatedDate = DateTime.UtcNow,
        };
        db.Projects.Add(project);
        db.SaveChanges();
        _projectId = project.Id;

        var issue = new Issue
        {
            ProjectId = _projectId,
            IssueNumber = 1,
            Title = "Test Issue",
            Status = IssueStatus.Open,
            Severity = IssueSeverity.Medium,
            Priority = IssuePriority.P2,
            Category = IssueCategory.Bug,
            CreatedByUpn = "admin@test.com",
            CreatedDate = DateTime.UtcNow,
            RowVersion = [],
        };
        db.Issues.Add(issue);
        db.SaveChanges();
        _issueId = issue.Id;
    }

    public void Dispose() => _factory.Dispose();

    private string AttachmentsUrl => $"/api/projects/{_projectId}/issues/{_issueId}/attachments";

    // ── GET ──────────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task GetAttachments_ReturnsEmptyList()
    {
        var client = _factory.CreateAuthenticatedClient();

        var response = await client.GetAsync(AttachmentsUrl);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await response.Content.ReadFromJsonAsync<List<object>>();
        body.Should().NotBeNull();
        body!.Should().BeEmpty();
    }

    // ── POST ─────────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Upload_ValidFile_Returns201()
    {
        var client = _factory.CreateAuthenticatedClient(role: SessionConstants.Admin);

        using var content = new MultipartFormDataContent();
        using var fileStream = new MemoryStream(new byte[] { 0x50, 0x4B, 0x03, 0x04 }); // minimal bytes
        content.Add(new StreamContent(fileStream), "file", "test-document.txt");

        var response = await client.PostAsync(AttachmentsUrl, content);

        response.StatusCode.Should().Be(HttpStatusCode.Created);
    }

    [Fact]
    public async Task Upload_FileTooLarge_Returns400()
    {
        var client = _factory.CreateAuthenticatedClient(role: SessionConstants.Admin);

        // 26 MB exceeds the 25 MB limit
        var oversizedBytes = new byte[26 * 1024 * 1024];
        using var content = new MultipartFormDataContent();
        using var fileStream = new MemoryStream(oversizedBytes);
        content.Add(new StreamContent(fileStream), "file", "big.bin");

        var response = await client.PostAsync(AttachmentsUrl, content);

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Upload_AsViewer_Returns403()
    {
        var client = _factory.CreateAuthenticatedClient("viewer@test.com", SessionConstants.Viewer);

        using var content = new MultipartFormDataContent();
        using var fileStream = new MemoryStream(new byte[] { 1, 2, 3 });
        content.Add(new StreamContent(fileStream), "file", "file.txt");

        var response = await client.PostAsync(AttachmentsUrl, content);

        ((int)response.StatusCode).Should().Be(403);
    }

    // ── DELETE ───────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Delete_Attachment_Returns204()
    {
        // First upload an attachment
        var client = _factory.CreateAuthenticatedClient(role: SessionConstants.Admin);

        using var uploadContent = new MultipartFormDataContent();
        using var fileStream = new MemoryStream(new byte[] { 0xFF, 0xFE, 0x00 });
        uploadContent.Add(new StreamContent(fileStream), "file", "deleteme.txt");

        var uploadResponse = await client.PostAsync(AttachmentsUrl, uploadContent);
        uploadResponse.StatusCode.Should().Be(HttpStatusCode.Created);

        var attachment = await uploadResponse.Content.ReadFromJsonAsync<AttachmentDto>();
        attachment.Should().NotBeNull();

        // Now delete it
        var deleteResponse = await client.DeleteAsync($"{AttachmentsUrl}/{attachment!.Id}");

        deleteResponse.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    // ── Unauthorized ─────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task GetAttachments_NoAuthHeader_Returns401()
    {
        var client = _factory.CreateClient();
        // No SWA header — not authenticated

        var response = await client.GetAsync(AttachmentsUrl);

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    // Minimal DTO for deserializing upload response
    private sealed record AttachmentDto(int Id, string OriginalFilename, string MimeType);
}
