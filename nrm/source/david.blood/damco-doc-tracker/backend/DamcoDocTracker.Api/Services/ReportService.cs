using DamcoDocTracker.Api.Data;
using DamcoDocTracker.Api.Dtos;
using Microsoft.EntityFrameworkCore;

namespace DamcoDocTracker.Api.Services;

public class ReportService : IReportService
{
    private readonly AppDbContext _db;

    public ReportService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<ReportMetricsDto> GetMetricsAsync()
    {
        var documents = await _db.Documents
            .Include(d => d.StatusHistories)
            .ToListAsync();

        var totalDocuments = documents.Count;

        // Status breakdown
        var statusBreakdown = documents
            .GroupBy(d => d.CurrentStatus)
            .Select(g => new StatusBreakdownDto(g.Key, g.Count()))
            .ToList();

        // Avg response time: business days between "Feedback Sent" and "Response Received"
        var responseTimes = new List<int>();
        foreach (var doc in documents)
        {
            var feedbackSent = doc.StatusHistories
                .FirstOrDefault(h => h.Status == "Feedback Sent");
            var responseReceived = doc.StatusHistories
                .FirstOrDefault(h => h.Status == "Response Received");

            if (feedbackSent is not null && responseReceived is not null)
            {
                var businessDays = CountBusinessDays(feedbackSent.ChangedAt, responseReceived.ChangedAt);
                responseTimes.Add(businessDays);
            }
        }

        double? avgResponseTimeDays = responseTimes.Count > 0
            ? Math.Round(responseTimes.Average(), 1)
            : null;

        // Aging documents
        var thresholdDays = await GetAgingThresholdAsync();
        var agingDocs = GetAgingDocuments(documents, thresholdDays);

        return new ReportMetricsDto(
            avgResponseTimeDays,
            totalDocuments,
            agingDocs.Count,
            statusBreakdown,
            agingDocs
        );
    }

    public async Task<NotificationDto> GetAgingNotificationsAsync()
    {
        var thresholdDays = await GetAgingThresholdAsync();
        var documents = await _db.Documents
            .Include(d => d.StatusHistories)
            .ToListAsync();

        var agingDocs = GetAgingDocuments(documents, thresholdDays);

        return new NotificationDto(agingDocs.Count, thresholdDays, agingDocs);
    }

    private async Task<int> GetAgingThresholdAsync()
    {
        var setting = await _db.AppSettings
            .FirstOrDefaultAsync(s => s.SettingKey == "aging_threshold_days");

        return setting is not null && int.TryParse(setting.SettingValue, out var val) ? val : 2;
    }

    private static List<AgingDocumentDto> GetAgingDocuments(
        List<Models.Document> documents, int thresholdDays)
    {
        var now = DateTime.UtcNow;
        var activeStatuses = new[] { "Feedback Sent" };

        return documents
            .Where(d => activeStatuses.Contains(d.CurrentStatus))
            .Select(d =>
            {
                var lastChange = d.StatusHistories
                    .Where(h => h.Status == d.CurrentStatus)
                    .OrderByDescending(h => h.ChangedAt)
                    .FirstOrDefault();

                var daysAging = lastChange is not null
                    ? CountBusinessDays(lastChange.ChangedAt, now)
                    : 0;

                return new { Doc = d, DaysAging = daysAging };
            })
            .Where(x => x.DaysAging > thresholdDays)
            .Select(x => new AgingDocumentDto(
                x.Doc.Id, x.Doc.Name, x.Doc.DocumentType, x.Doc.CurrentStatus, x.DaysAging
            ))
            .ToList();
    }

    internal static int CountBusinessDays(DateTime start, DateTime end)
    {
        if (end <= start) return 0;

        var count = 0;
        var current = start.Date.AddDays(1);
        var endDate = end.Date;

        while (current <= endDate)
        {
            if (current.DayOfWeek != DayOfWeek.Saturday && current.DayOfWeek != DayOfWeek.Sunday)
                count++;
            current = current.AddDays(1);
        }

        return count;
    }
}
