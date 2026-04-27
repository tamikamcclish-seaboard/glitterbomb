using WorkCockpit.Api.Models;
using WorkCockpit.Api.Services;

namespace WorkCockpit.Tests;

public class AgingCalculationTests
{
    private readonly AgingCalculationService _svc = new();

    // ── GetAgingBand boundary values ─────────────────────────────────────

    [Theory]
    [InlineData(0,  "Green")]
    [InlineData(13, "Green")]
    [InlineData(14, "Yellow")]
    [InlineData(29, "Yellow")]
    [InlineData(30, "Orange")]
    [InlineData(59, "Orange")]
    [InlineData(60, "Red")]
    [InlineData(365, "Red")]
    public void GetAgingBand_BoundaryValues(int days, string expected)
    {
        Assert.Equal(expected, _svc.GetAgingBand(days));
    }

    // ── IsDecay ───────────────────────────────────────────────────────────

    [Fact]
    public void IsDecay_CadenceExceeded_ReturnsTrue()
    {
        var item = new WorkItem
        {
            Status = "Delegated",
            ExpectedUpdateCadenceDays = 7,
            LastUpdateLoggedAt = DateTimeOffset.UtcNow.AddDays(-8),
        };
        Assert.True(_svc.IsDecay(item, DateTimeOffset.UtcNow));
    }

    [Fact]
    public void IsDecay_CadenceNotExceeded_ReturnsFalse()
    {
        var item = new WorkItem
        {
            Status = "Delegated",
            ExpectedUpdateCadenceDays = 7,
            LastUpdateLoggedAt = DateTimeOffset.UtcNow.AddDays(-6),
        };
        Assert.False(_svc.IsDecay(item, DateTimeOffset.UtcNow));
    }

    [Fact]
    public void IsDecay_NotDelegated_ReturnsFalse()
    {
        var item = new WorkItem
        {
            Status = "Active",
            ExpectedUpdateCadenceDays = 7,
            LastUpdateLoggedAt = DateTimeOffset.UtcNow.AddDays(-8),
        };
        Assert.False(_svc.IsDecay(item, DateTimeOffset.UtcNow));
    }

    [Fact]
    public void IsDecay_NoCadenceSet_ReturnsFalse()
    {
        var item = new WorkItem
        {
            Status = "Delegated",
            ExpectedUpdateCadenceDays = null,
            LastUpdateLoggedAt = DateTimeOffset.UtcNow.AddDays(-99),
        };
        Assert.False(_svc.IsDecay(item, DateTimeOffset.UtcNow));
    }

    [Fact]
    public void IsDecay_NoLastUpdateLog_ReturnsFalse()
    {
        var item = new WorkItem
        {
            Status = "Delegated",
            ExpectedUpdateCadenceDays = 7,
            LastUpdateLoggedAt = null,
        };
        Assert.False(_svc.IsDecay(item, DateTimeOffset.UtcNow));
    }

    // ── IsOverdueOnHold boundary ──────────────────────────────────────────

    [Fact]
    public void IsOverdueOnHold_AtThreshold_ReturnsFalse()
    {
        // Just under the 14-day threshold — not overdue yet
        var item = new WorkItem
        {
            Status = "On Hold",
            LastModifiedAt = DateTimeOffset.UtcNow.AddDays(-13).AddHours(-23),
        };
        Assert.False(_svc.IsOverdueOnHold(item, DateTimeOffset.UtcNow, 14));
    }

    [Fact]
    public void IsOverdueOnHold_OneDayBeyondThreshold_ReturnsTrue()
    {
        var item = new WorkItem
        {
            Status = "On Hold",
            LastModifiedAt = DateTimeOffset.UtcNow.AddDays(-15),
        };
        Assert.True(_svc.IsOverdueOnHold(item, DateTimeOffset.UtcNow, 14));
    }

    [Fact]
    public void IsOverdueOnHold_NotOnHold_ReturnsFalse()
    {
        var item = new WorkItem
        {
            Status = "Active",
            LastModifiedAt = DateTimeOffset.UtcNow.AddDays(-99),
        };
        Assert.False(_svc.IsOverdueOnHold(item, DateTimeOffset.UtcNow, 14));
    }

    // ── GetTotalActiveTimeDays multi-segment ─────────────────────────────

    [Fact]
    public void GetTotalActiveTimeDays_MultipleSegments_SumsClock()
    {
        var now = DateTimeOffset.UtcNow;
        var records = new List<TimeInStatusRecord>
        {
            // Completed Active segment: 2 days (2 * 24 * 60 min)
            new() { Status = "Active",    StartedAt = now.AddDays(-5), EndedAt = now.AddDays(-3), DurationMinutes = 2 * 24 * 60 },
            // Completed Delegated segment: 3 days
            new() { Status = "Delegated", StartedAt = now.AddDays(-3), EndedAt = now.AddDays(-0), DurationMinutes = 3 * 24 * 60 },
            // On Hold doesn't count
            new() { Status = "On Hold",   StartedAt = now.AddDays(-10), EndedAt = now.AddDays(-5), DurationMinutes = 5 * 24 * 60 },
        };
        Assert.Equal(5, _svc.GetTotalActiveTimeDays(records));
    }

    [Fact]
    public void GetTotalActiveTimeDays_OpenSegment_IncludesCurrentTime()
    {
        var now = DateTimeOffset.UtcNow;
        var records = new List<TimeInStatusRecord>
        {
            // Open Active segment: started ~2 days ago — no DurationMinutes, no EndedAt
            new() { Status = "Active", StartedAt = now.AddDays(-2), EndedAt = null, DurationMinutes = null },
        };
        var result = _svc.GetTotalActiveTimeDays(records);
        // Should be 1 or 2 depending on exact seconds - allow range
        Assert.InRange(result, 1, 3);
    }

    // ── GetDaysSinceLastUpdate ────────────────────────────────────────────

    [Fact]
    public void GetDaysSinceLastUpdate_WhenSet_ReturnsPositive()
    {
        var item = new WorkItem
        {
            LastUpdateLoggedAt = DateTimeOffset.UtcNow.AddDays(-5),
        };
        Assert.Equal(5, _svc.GetDaysSinceLastUpdate(item));
    }

    [Fact]
    public void GetDaysSinceLastUpdate_WhenNull_ReturnsNull()
    {
        var item = new WorkItem { LastUpdateLoggedAt = null };
        Assert.Null(_svc.GetDaysSinceLastUpdate(item));
    }
}
