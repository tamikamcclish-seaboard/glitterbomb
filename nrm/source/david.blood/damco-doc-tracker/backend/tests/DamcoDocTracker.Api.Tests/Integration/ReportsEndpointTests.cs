using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DamcoDocTracker.Api.Dtos;
using DamcoDocTracker.Api.Models;

namespace DamcoDocTracker.Api.Tests.Integration;

[Trait("Category", "Integration")]
public class ReportsEndpointTests : IClassFixture<CustomWebApplicationFactory>, IAsyncLifetime
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _viewerClient;
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public ReportsEndpointTests(CustomWebApplicationFactory factory)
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
    public async Task GetMetrics_ReturnsCorrectShape()
    {
        // Arrange — seed documents in various statuses
        SeedDocumentsForMetrics();

        // Act
        var response = await _viewerClient.GetAsync("/api/reports/metrics");

        // Assert
        response.EnsureSuccessStatusCode();
        var metrics = await response.Content.ReadFromJsonAsync<ReportMetricsDto>(JsonOptions);
        Assert.NotNull(metrics);
        Assert.Equal(3, metrics.TotalDocuments);
        Assert.NotNull(metrics.StatusBreakdown);
        Assert.NotEmpty(metrics.StatusBreakdown);
        Assert.NotNull(metrics.AgingDocuments);
    }

    [Fact]
    public async Task GetMetrics_ReturnsStatusBreakdown()
    {
        // Arrange
        SeedDocumentsForMetrics();

        // Act
        var response = await _viewerClient.GetAsync("/api/reports/metrics");

        // Assert
        response.EnsureSuccessStatusCode();
        var metrics = await response.Content.ReadFromJsonAsync<ReportMetricsDto>(JsonOptions);
        Assert.NotNull(metrics);

        // We seeded 1 Received, 1 Under Review, 1 Feedback Sent
        Assert.Contains(metrics.StatusBreakdown, s => s.Status == "Received" && s.Count == 1);
        Assert.Contains(metrics.StatusBreakdown, s => s.Status == "Under Review" && s.Count == 1);
        Assert.Contains(metrics.StatusBreakdown, s => s.Status == "Feedback Sent" && s.Count == 1);
    }

    [Fact]
    public async Task GetMetrics_ReturnsEmptyWhenNoDocuments()
    {
        // Act
        var response = await _viewerClient.GetAsync("/api/reports/metrics");

        // Assert
        response.EnsureSuccessStatusCode();
        var metrics = await response.Content.ReadFromJsonAsync<ReportMetricsDto>(JsonOptions);
        Assert.NotNull(metrics);
        Assert.Equal(0, metrics.TotalDocuments);
        Assert.Null(metrics.AvgResponseTimeDays);
        Assert.Empty(metrics.StatusBreakdown);
    }

    private void SeedDocumentsForMetrics()
    {
        using var db = _factory.CreateDbContext();
        var now = DateTime.UtcNow;

        // Doc 1: Received
        var doc1 = new Document
        {
            Name = "Doc Received",
            DocumentType = "Policy",
            DateReceived = DateOnly.FromDateTime(now.AddDays(-5)),
            CurrentStatus = "Received",
            CreatedBy = "test@test.com",
            CreatedAt = now.AddDays(-5),
            UpdatedAt = now.AddDays(-5),
        };
        doc1.StatusHistories.Add(new StatusHistory
        {
            Status = "Received",
            ChangedBy = "Test User",
            ChangedAt = now.AddDays(-5),
        });

        // Doc 2: Under Review
        var doc2 = new Document
        {
            Name = "Doc Under Review",
            DocumentType = "Requirement",
            DateReceived = DateOnly.FromDateTime(now.AddDays(-10)),
            CurrentStatus = "Under Review",
            CreatedBy = "test@test.com",
            CreatedAt = now.AddDays(-10),
            UpdatedAt = now.AddDays(-3),
        };
        doc2.StatusHistories.Add(new StatusHistory
        {
            Status = "Received",
            ChangedBy = "Test User",
            ChangedAt = now.AddDays(-10),
        });
        doc2.StatusHistories.Add(new StatusHistory
        {
            Status = "Under Review",
            ChangedBy = "Test User",
            ChangedAt = now.AddDays(-3),
        });

        // Doc 3: Feedback Sent (for aging detection)
        var doc3 = new Document
        {
            Name = "Doc Feedback Sent",
            DocumentType = "Test Plan",
            DateReceived = DateOnly.FromDateTime(now.AddDays(-15)),
            CurrentStatus = "Feedback Sent",
            CreatedBy = "test@test.com",
            CreatedAt = now.AddDays(-15),
            UpdatedAt = now.AddDays(-7),
        };
        doc3.StatusHistories.Add(new StatusHistory
        {
            Status = "Received",
            ChangedBy = "Test User",
            ChangedAt = now.AddDays(-15),
        });
        doc3.StatusHistories.Add(new StatusHistory
        {
            Status = "Under Review",
            ChangedBy = "Test User",
            ChangedAt = now.AddDays(-12),
        });
        doc3.StatusHistories.Add(new StatusHistory
        {
            Status = "Feedback Sent",
            ChangedBy = "Test User",
            ChangedAt = now.AddDays(-7),
        });

        db.Documents.AddRange(doc1, doc2, doc3);
        db.SaveChanges();
    }
}
