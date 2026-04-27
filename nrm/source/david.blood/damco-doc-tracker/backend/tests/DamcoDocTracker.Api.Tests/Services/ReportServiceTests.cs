using DamcoDocTracker.Api.Data;
using DamcoDocTracker.Api.Models;
using DamcoDocTracker.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace DamcoDocTracker.Api.Tests.Services;

[Trait("Category", "Unit")]
public class ReportServiceTests : IDisposable
{
    private readonly AppDbContext _db;
    private readonly ReportService _sut;

    public ReportServiceTests()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        _db = new AppDbContext(options);
        _sut = new ReportService(_db);

        _db.AppSettings.Add(new AppSetting
        {
            SettingKey = "aging_threshold_days",
            SettingValue = "2",
            UpdatedAt = DateTime.UtcNow
        });
        _db.SaveChanges();
    }

    public void Dispose() => _db.Dispose();

    private Document AddDocument(string name, string status,
        params (string status, DateTime changedAt)[] history)
    {
        var doc = new Document
        {
            Name = name,
            DocumentType = "Policy",
            DateReceived = DateOnly.FromDateTime(DateTime.UtcNow),
            CurrentStatus = status,
            CreatedAt = DateTime.UtcNow,
            CreatedBy = "user@test.com",
            UpdatedAt = DateTime.UtcNow,
        };
        foreach (var (s, at) in history)
        {
            doc.StatusHistories.Add(new StatusHistory
            {
                Status = s,
                ChangedBy = "Test User",
                ChangedAt = at,
            });
        }
        _db.Documents.Add(doc);
        _db.SaveChanges();
        return doc;
    }

    [Fact]
    public async Task GetMetricsAsync_ReturnsTotalDocumentCount()
    {
        AddDocument("A", "Received", ("Received", DateTime.UtcNow));
        AddDocument("B", "Received", ("Received", DateTime.UtcNow));
        AddDocument("C", "Under Review", ("Under Review", DateTime.UtcNow));

        var metrics = await _sut.GetMetricsAsync();

        Assert.Equal(3, metrics.TotalDocuments);
    }

    [Fact]
    public async Task GetMetricsAsync_CalculatesStatusBreakdown()
    {
        AddDocument("A", "Received", ("Received", DateTime.UtcNow));
        AddDocument("B", "Under Review", ("Under Review", DateTime.UtcNow));
        AddDocument("C", "Received", ("Received", DateTime.UtcNow));

        var metrics = await _sut.GetMetricsAsync();

        Assert.Equal(2, metrics.StatusBreakdown.Count);
        Assert.Contains(metrics.StatusBreakdown, s => s.Status == "Received" && s.Count == 2);
        Assert.Contains(metrics.StatusBreakdown, s => s.Status == "Under Review" && s.Count == 1);
    }

    [Fact]
    public async Task GetMetricsAsync_CalculatesAvgResponseTimeInBusinessDays()
    {
        // Friday March 6, 2026 → Monday March 9, 2026 = 1 business day
        var feedbackSent = new DateTime(2026, 3, 6, 10, 0, 0, DateTimeKind.Utc);
        var responseReceived = new DateTime(2026, 3, 9, 10, 0, 0, DateTimeKind.Utc);

        AddDocument("Doc1", "Response Received",
            ("Feedback Sent", feedbackSent),
            ("Response Received", responseReceived));

        var metrics = await _sut.GetMetricsAsync();

        Assert.NotNull(metrics.AvgResponseTimeDays);
        Assert.Equal(1.0, metrics.AvgResponseTimeDays);
    }

    [Fact]
    public async Task GetMetricsAsync_ExcludesWeekendsFromResponseTime()
    {
        // Monday March 2, 2026 → Monday March 9, 2026 = 5 business days (not 7 calendar days)
        var feedbackSent = new DateTime(2026, 3, 2, 10, 0, 0, DateTimeKind.Utc);
        var responseReceived = new DateTime(2026, 3, 9, 10, 0, 0, DateTimeKind.Utc);

        AddDocument("Doc1", "Response Received",
            ("Feedback Sent", feedbackSent),
            ("Response Received", responseReceived));

        var metrics = await _sut.GetMetricsAsync();

        Assert.Equal(5.0, metrics.AvgResponseTimeDays);
    }

    [Fact]
    public async Task GetMetricsAsync_ReturnsNullAvg_WhenNoFeedbackResponsePairs()
    {
        AddDocument("Doc1", "Received", ("Received", DateTime.UtcNow));

        var metrics = await _sut.GetMetricsAsync();

        Assert.Null(metrics.AvgResponseTimeDays);
    }

    [Fact]
    public async Task GetMetricsAsync_IdentifiesAgingDocuments_PastThreshold()
    {
        // "Feedback Sent" 30 days ago → well past 2 business-day threshold
        AddDocument("Aging Doc", "Feedback Sent",
            ("Feedback Sent", DateTime.UtcNow.AddDays(-30)));

        var metrics = await _sut.GetMetricsAsync();

        Assert.Equal(1, metrics.AgingDocumentCount);
        Assert.Single(metrics.AgingDocuments);
        Assert.Equal("Aging Doc", metrics.AgingDocuments[0].Name);
    }

    [Fact]
    public async Task GetMetricsAsync_ExcludesNonAgingDocuments()
    {
        // "Feedback Sent" very recently — within threshold
        AddDocument("Fresh Doc", "Feedback Sent",
            ("Feedback Sent", DateTime.UtcNow));
        // "Under Review" is not a monitored aging status
        AddDocument("Review Doc", "Under Review",
            ("Under Review", DateTime.UtcNow.AddDays(-30)));

        var metrics = await _sut.GetMetricsAsync();

        Assert.Equal(0, metrics.AgingDocumentCount);
        Assert.Empty(metrics.AgingDocuments);
    }

    [Fact]
    public async Task GetAgingNotificationsAsync_ReturnsCorrectNotification()
    {
        AddDocument("Old Doc", "Feedback Sent",
            ("Feedback Sent", DateTime.UtcNow.AddDays(-30)));

        var notification = await _sut.GetAgingNotificationsAsync();

        Assert.Equal(1, notification.AgingCount);
        Assert.Equal(2, notification.ThresholdDays);
        Assert.Single(notification.AgingDocuments);
    }
}
