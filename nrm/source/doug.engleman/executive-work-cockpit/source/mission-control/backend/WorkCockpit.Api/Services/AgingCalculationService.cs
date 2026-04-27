using WorkCockpit.Api.Models;

namespace WorkCockpit.Api.Services;

public class AgingCalculationService
{
    public int GetTotalLifecycleDays(WorkItem item)
    {
        var end = StateMachine.IsTerminal(item.Status) ? item.LastModifiedAt : DateTimeOffset.UtcNow;
        return (int)(end - item.CreatedAt).TotalDays;
    }

    public int GetTotalActiveTimeDays(IEnumerable<TimeInStatusRecord> records)
    {
        var totalMinutes = records
            .Where(r => StateMachine.ClockRunning.Contains(r.Status, StringComparer.OrdinalIgnoreCase))
            .Sum(r =>
            {
                if (r.DurationMinutes.HasValue) return r.DurationMinutes.Value;
                var end = r.EndedAt ?? DateTimeOffset.UtcNow;
                return (int)(end - r.StartedAt).TotalMinutes;
            });
        return totalMinutes / 60 / 24;
    }

    public int GetTimeInCurrentStatusDays(WorkItem item, IEnumerable<TimeInStatusRecord> records)
    {
        var current = records
            .Where(r => r.Status.Equals(item.Status, StringComparison.OrdinalIgnoreCase) && r.EndedAt == null)
            .OrderByDescending(r => r.StartedAt)
            .FirstOrDefault();

        if (current == null) return 0;
        return (int)(DateTimeOffset.UtcNow - current.StartedAt).TotalDays;
    }

    public int GetHoldCycleCount(IEnumerable<StatusHistory> histories)
        => histories.Count(h => h.ToStatus.Equals("On Hold", StringComparison.OrdinalIgnoreCase));

    public string GetAgingBand(int activeTimeDays)
        => activeTimeDays < 14 ? "Green"
         : activeTimeDays < 30 ? "Yellow"
         : activeTimeDays < 60 ? "Orange"
         : "Red";

    public bool IsDecay(WorkItem item, DateTimeOffset now)
        => item.Status.Equals("Delegated", StringComparison.OrdinalIgnoreCase)
        && item.ExpectedUpdateCadenceDays.HasValue
        && item.LastUpdateLoggedAt.HasValue
        && (now - item.LastUpdateLoggedAt.Value).TotalDays > item.ExpectedUpdateCadenceDays.Value;

    public bool IsOverdueOnHold(WorkItem item, DateTimeOffset now, int thresholdDays)
        => item.Status.Equals("On Hold", StringComparison.OrdinalIgnoreCase)
        && (now - item.LastModifiedAt).TotalDays > thresholdDays;

    public int? GetDaysSinceLastUpdate(WorkItem item)
    {
        if (!item.LastUpdateLoggedAt.HasValue) return null;
        return (int)(DateTimeOffset.UtcNow - item.LastUpdateLoggedAt.Value).TotalDays;
    }
}
