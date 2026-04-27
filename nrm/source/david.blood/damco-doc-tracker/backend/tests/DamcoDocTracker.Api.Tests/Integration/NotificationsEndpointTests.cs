using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DamcoDocTracker.Api.Dtos;
using DamcoDocTracker.Api.Models;

namespace DamcoDocTracker.Api.Tests.Integration;

[Trait("Category", "Integration")]
public class NotificationsEndpointTests : IClassFixture<CustomWebApplicationFactory>, IAsyncLifetime
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _viewerClient;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public NotificationsEndpointTests(CustomWebApplicationFactory factory)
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
    public async Task GetAging_ReturnsNotificationWithCountAndThreshold()
    {
        // Arrange — seed a document stuck in "Feedback Sent" for many days
        SeedAgingDocument();

        // Act
        var response = await _viewerClient.GetAsync("/api/notifications/aging");

        // Assert
        response.EnsureSuccessStatusCode();
        var notification = await response.Content.ReadFromJsonAsync<NotificationDto>(JsonOptions);
        Assert.NotNull(notification);
        Assert.True(notification.ThresholdDays > 0);
        Assert.Equal(notification.AgingDocuments.Count, notification.AgingCount);
        Assert.Contains(notification.AgingDocuments, d => d.Name == "Aging Doc");
    }

    [Fact]
    public async Task GetAging_ReturnsEmptyWhenNoAgingDocuments()
    {
        // Arrange — seed a fresh "Received" document (not aging)
        SeedFreshDocument();

        // Act
        var response = await _viewerClient.GetAsync("/api/notifications/aging");

        // Assert
        response.EnsureSuccessStatusCode();
        var notification = await response.Content.ReadFromJsonAsync<NotificationDto>(JsonOptions);
        Assert.NotNull(notification);
        Assert.Equal(0, notification.AgingCount);
        Assert.Empty(notification.AgingDocuments);
    }

    private void SeedAgingDocument()
    {
        using var db = _factory.CreateDbContext();
        var now = DateTime.UtcNow;

        var doc = new Document
        {
            Name = "Aging Doc",
            DocumentType = "Policy",
            DateReceived = DateOnly.FromDateTime(now.AddDays(-30)),
            CurrentStatus = "Feedback Sent",
            CreatedBy = "test@test.com",
            CreatedAt = now.AddDays(-30),
            UpdatedAt = now.AddDays(-20),
        };
        doc.StatusHistories.Add(new StatusHistory
        {
            Status = "Received",
            ChangedBy = "Test User",
            ChangedAt = now.AddDays(-30),
        });
        doc.StatusHistories.Add(new StatusHistory
        {
            Status = "Under Review",
            ChangedBy = "Test User",
            ChangedAt = now.AddDays(-25),
        });
        doc.StatusHistories.Add(new StatusHistory
        {
            Status = "Feedback Sent",
            ChangedBy = "Test User",
            ChangedAt = now.AddDays(-20),
        });

        db.Documents.Add(doc);
        db.SaveChanges();
    }

    private void SeedFreshDocument()
    {
        using var db = _factory.CreateDbContext();
        var now = DateTime.UtcNow;

        var doc = new Document
        {
            Name = "Fresh Doc",
            DocumentType = "Policy",
            DateReceived = DateOnly.FromDateTime(now),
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
}
