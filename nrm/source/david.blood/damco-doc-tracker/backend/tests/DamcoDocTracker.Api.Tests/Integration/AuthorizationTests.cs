using System.Net;
using System.Net.Http.Json;
using DamcoDocTracker.Api.Dtos;
using DamcoDocTracker.Api.Models;

namespace DamcoDocTracker.Api.Tests.Integration;

[Trait("Category", "Integration")]
public class AuthorizationTests : IClassFixture<CustomWebApplicationFactory>, IAsyncLifetime
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _anonymousClient;
    private readonly HttpClient _viewerClient;
    private readonly HttpClient _managerClient;

    public AuthorizationTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _anonymousClient = factory.CreateAnonymousClient();
        _viewerClient = factory.CreateViewerClient();
        _managerClient = factory.CreateManagerClient();
    }

    public Task InitializeAsync()
    {
        _factory.ResetDatabase();
        return Task.CompletedTask;
    }

    public Task DisposeAsync() => Task.CompletedTask;

    // --- Unauthenticated requests return 401 ---

    [Fact]
    public async Task Anonymous_GetDocuments_Returns401()
    {
        var response = await _anonymousClient.GetAsync("/api/documents");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Anonymous_PostDocument_Returns401()
    {
        var dto = new CreateDocumentDto
        {
            Name = "Anon Doc",
            DocumentType = "Policy",
            DateReceived = DateOnly.FromDateTime(DateTime.UtcNow),
        };
        var response = await _anonymousClient.PostAsJsonAsync("/api/documents", dto);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Anonymous_GetReports_Returns401()
    {
        var response = await _anonymousClient.GetAsync("/api/reports/metrics");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Anonymous_GetNotifications_Returns401()
    {
        var response = await _anonymousClient.GetAsync("/api/notifications/aging");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Anonymous_GetMe_Returns401()
    {
        var response = await _anonymousClient.GetAsync("/api/me");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    // --- Team viewer (non-manager) forbidden from create/update-status ---

    [Fact]
    public async Task Viewer_PostDocument_Returns403()
    {
        var dto = new CreateDocumentDto
        {
            Name = "Viewer Create Attempt",
            DocumentType = "Policy",
            DateReceived = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)),
        };
        var response = await _viewerClient.PostAsJsonAsync("/api/documents", dto);
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Viewer_UpdateStatus_Returns403()
    {
        // Arrange — seed a document to attempt status update
        var docId = SeedDocument();
        var dto = new UpdateStatusDto { Comment = "Viewer status attempt" };

        // Act
        var response = await _viewerClient.PutAsJsonAsync($"/api/documents/{docId}/status", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    // --- Authenticated users CAN access GET endpoints and POST comments ---

    [Fact]
    public async Task Viewer_GetDocuments_ReturnsOk()
    {
        var response = await _viewerClient.GetAsync("/api/documents");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Viewer_GetReports_ReturnsOk()
    {
        var response = await _viewerClient.GetAsync("/api/reports/metrics");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Viewer_GetNotifications_ReturnsOk()
    {
        var response = await _viewerClient.GetAsync("/api/notifications/aging");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Viewer_PostComment_Returns201()
    {
        // Arrange — seed a document
        var docId = SeedDocument();
        var dto = new CreateCommentDto { Body = "Viewer comment" };

        // Act
        var response = await _viewerClient.PostAsJsonAsync($"/api/documents/{docId}/comments", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task Manager_GetDocuments_ReturnsOk()
    {
        var response = await _managerClient.GetAsync("/api/documents");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Manager_PostDocument_Returns201()
    {
        var dto = new CreateDocumentDto
        {
            Name = "Manager Doc",
            DocumentType = "Requirement",
            DateReceived = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)),
        };
        var response = await _managerClient.PostAsJsonAsync("/api/documents", dto);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    private int SeedDocument()
    {
        using var db = _factory.CreateDbContext();
        var now = DateTime.UtcNow;
        var doc = new Document
        {
            Name = "Auth Test Doc",
            DocumentType = "Policy",
            DateReceived = DateOnly.FromDateTime(now.AddDays(-3)),
            CurrentStatus = "Received",
            CreatedBy = "test@test.com",
            CreatedAt = now,
            UpdatedAt = now,
        };
        doc.StatusHistories.Add(new StatusHistory
        {
            Status = "Received",
            ChangedBy = "Test User",
            ChangedAt = now,
        });
        db.Documents.Add(doc);
        db.SaveChanges();
        return doc.Id;
    }
}
