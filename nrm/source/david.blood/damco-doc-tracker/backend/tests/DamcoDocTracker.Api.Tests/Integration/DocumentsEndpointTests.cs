using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DamcoDocTracker.Api.Dtos;
using DamcoDocTracker.Api.Models;

namespace DamcoDocTracker.Api.Tests.Integration;

[Trait("Category", "Integration")]
public class DocumentsEndpointTests : IClassFixture<CustomWebApplicationFactory>, IAsyncLifetime
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _managerClient;
    private readonly HttpClient _viewerClient;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public DocumentsEndpointTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _managerClient = factory.CreateManagerClient();
        _viewerClient = factory.CreateViewerClient();
    }

    public Task InitializeAsync()
    {
        _factory.ResetDatabase();
        return Task.CompletedTask;
    }

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task GetAll_ReturnsSeededDocuments()
    {
        // Arrange — seed a document
        SeedDocument("Test Doc 1", "Policy");

        // Act
        var response = await _viewerClient.GetAsync("/api/documents");

        // Assert
        response.EnsureSuccessStatusCode();
        var docs = await response.Content.ReadFromJsonAsync<List<DocumentListDto>>(JsonOptions);
        Assert.NotNull(docs);
        Assert.Contains(docs, d => d.Name == "Test Doc 1" && d.DocumentType == "Policy");
    }

    [Fact]
    public async Task GetAll_ReturnsEmptyListWhenNoDocuments()
    {
        // Act
        var response = await _viewerClient.GetAsync("/api/documents");

        // Assert
        response.EnsureSuccessStatusCode();
        var docs = await response.Content.ReadFromJsonAsync<List<DocumentListDto>>(JsonOptions);
        Assert.NotNull(docs);
        Assert.Empty(docs);
    }

    [Fact]
    public async Task GetById_ReturnsDocumentWithHistoryAndComments()
    {
        // Arrange
        var docId = SeedDocumentWithHistoryAndComments();

        // Act
        var response = await _viewerClient.GetAsync($"/api/documents/{docId}");

        // Assert
        response.EnsureSuccessStatusCode();
        var doc = await response.Content.ReadFromJsonAsync<DocumentDto>(JsonOptions);
        Assert.NotNull(doc);
        Assert.Equal("Full Doc", doc.Name);
        Assert.Equal("Requirement", doc.DocumentType);
        Assert.NotEmpty(doc.StatusHistory);
        Assert.NotEmpty(doc.Comments);
    }

    [Fact]
    public async Task GetById_Returns404WhenNotFound()
    {
        // Act
        var response = await _viewerClient.GetAsync("/api/documents/99999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Create_Returns201WithValidData()
    {
        // Arrange
        var dto = new CreateDocumentDto
        {
            Name = "New Test Document",
            DocumentType = "Policy",
            DateReceived = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)),
            Notes = "Integration test notes"
        };

        // Act
        var response = await _managerClient.PostAsJsonAsync("/api/documents", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var doc = await response.Content.ReadFromJsonAsync<DocumentDto>(JsonOptions);
        Assert.NotNull(doc);
        Assert.Equal("New Test Document", doc.Name);
        Assert.Equal("Policy", doc.DocumentType);
        Assert.Equal("Received", doc.CurrentStatus);
        Assert.NotNull(doc.StatusHistory);
        Assert.Single(doc.StatusHistory);
        Assert.Equal("Received", doc.StatusHistory[0].Status);
    }

    [Fact]
    public async Task Create_Returns400WithInvalidDocumentType()
    {
        // Arrange
        var dto = new CreateDocumentDto
        {
            Name = "Bad Type Doc",
            DocumentType = "InvalidType",
            DateReceived = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)),
        };

        // Act
        var response = await _managerClient.PostAsJsonAsync("/api/documents", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_Returns400WithEmptyName()
    {
        // Arrange
        var dto = new CreateDocumentDto
        {
            Name = "",
            DocumentType = "Policy",
            DateReceived = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)),
        };

        // Act
        var response = await _managerClient.PostAsJsonAsync("/api/documents", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateStatus_AdvancesStatusAndReturnsOk()
    {
        // Arrange — create a document via the API
        var createDto = new CreateDocumentDto
        {
            Name = "Status Test Doc",
            DocumentType = "Test Plan",
            DateReceived = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)),
        };
        var createResponse = await _managerClient.PostAsJsonAsync("/api/documents", createDto);
        var created = await createResponse.Content.ReadFromJsonAsync<DocumentDto>(JsonOptions);
        Assert.NotNull(created);

        var updateDto = new UpdateStatusDto { Comment = "Moving to review" };

        // Act
        var response = await _managerClient.PutAsJsonAsync($"/api/documents/{created.Id}/status", updateDto);

        // Assert
        response.EnsureSuccessStatusCode();
        var updated = await response.Content.ReadFromJsonAsync<DocumentDto>(JsonOptions);
        Assert.NotNull(updated);
        Assert.Equal("Under Review", updated.CurrentStatus);
        Assert.Equal(2, updated.StatusHistory.Count); // Received + Under Review
    }

    [Fact]
    public async Task UpdateStatus_Returns404WhenDocumentNotFound()
    {
        // Arrange
        var updateDto = new UpdateStatusDto { Comment = "Should fail" };

        // Act
        var response = await _managerClient.PutAsJsonAsync("/api/documents/99999/status", updateDto);

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    private void SeedDocument(string name, string documentType)
    {
        using var db = _factory.CreateDbContext();
        var now = DateTime.UtcNow;
        var doc = new Document
        {
            Name = name,
            DocumentType = documentType,
            DateReceived = DateOnly.FromDateTime(now.AddDays(-5)),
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
    }

    private int SeedDocumentWithHistoryAndComments()
    {
        using var db = _factory.CreateDbContext();
        var now = DateTime.UtcNow;
        var doc = new Document
        {
            Name = "Full Doc",
            DocumentType = "Requirement",
            DateReceived = DateOnly.FromDateTime(now.AddDays(-10)),
            CurrentStatus = "Under Review",
            CreatedBy = "test@test.com",
            CreatedAt = now.AddDays(-10),
            UpdatedAt = now,
        };
        doc.StatusHistories.Add(new StatusHistory
        {
            Status = "Received",
            ChangedBy = "Test User",
            ChangedAt = now.AddDays(-10),
        });
        doc.StatusHistories.Add(new StatusHistory
        {
            Status = "Under Review",
            ChangedBy = "Test User",
            ChangedAt = now,
            Comment = "Starting review",
        });
        doc.Comments.Add(new Comment
        {
            Body = "Test comment",
            AuthorName = "Commenter",
            AuthorEmail = "commenter@test.com",
            CreatedAt = now,
        });
        db.Documents.Add(doc);
        db.SaveChanges();
        return doc.Id;
    }
}
