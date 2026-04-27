using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DamcoDocTracker.Api.Dtos;
using DamcoDocTracker.Api.Models;

namespace DamcoDocTracker.Api.Tests.Integration;

[Trait("Category", "Integration")]
public class CommentsEndpointTests : IClassFixture<CustomWebApplicationFactory>, IAsyncLifetime
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _viewerClient;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public CommentsEndpointTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _viewerClient = factory.CreateViewerClient();
    }

    public Task InitializeAsync()
    {
        _factory.ResetDatabase();
        return Task.CompletedTask;
    }

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task CreateComment_Returns201WithValidBody()
    {
        // Arrange
        var docId = SeedDocument();
        var dto = new CreateCommentDto { Body = "Great document!" };

        // Act
        var response = await _viewerClient.PostAsJsonAsync($"/api/documents/{docId}/comments", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var comment = await response.Content.ReadFromJsonAsync<CommentDto>(JsonOptions);
        Assert.NotNull(comment);
        Assert.Equal("Great document!", comment.Body);
        Assert.Equal("viewer@seaboardfoods.com", comment.AuthorEmail);
    }

    [Fact]
    public async Task CreateComment_Returns400WithEmptyBody()
    {
        // Arrange
        var docId = SeedDocument();
        var dto = new CreateCommentDto { Body = "   " };

        // Act
        var response = await _viewerClient.PostAsJsonAsync($"/api/documents/{docId}/comments", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateComment_Returns404WhenDocumentNotFound()
    {
        // Arrange
        var dto = new CreateCommentDto { Body = "Comment on missing doc" };

        // Act
        var response = await _viewerClient.PostAsJsonAsync("/api/documents/99999/comments", dto);

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    private int SeedDocument()
    {
        using var db = _factory.CreateDbContext();
        var now = DateTime.UtcNow;
        var doc = new Document
        {
            Name = "Comment Target Doc",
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
