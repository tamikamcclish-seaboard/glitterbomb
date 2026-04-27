using Microsoft.EntityFrameworkCore;
using WorkCockpit.Api.Data;
using WorkCockpit.Api.DTOs;

namespace WorkCockpit.Api.Services;

/// <summary>
/// Evaluates all Delegated work items and returns those where the time since
/// the last update exceeds the item's expected cadence (or the default cadence
/// from Settings when the item has no cadence set).
/// </summary>
public class DelegationDecayService
{
    private readonly WorkCockpitDbContext _db;
    private readonly AgingCalculationService _aging;

    public DelegationDecayService(WorkCockpitDbContext db, AgingCalculationService aging)
    {
        _db = db;
        _aging = aging;
    }

    /// <summary>
    /// Returns all Delegated items currently in decay state, ordered by
    /// days-overdue descending (most overdue first).
    /// </summary>
    public async Task<IReadOnlyList<WorkItemListDto>> GetDecayItemsAsync()
    {
        var settings = await _db.Settings.AsNoTracking().FirstOrDefaultAsync()
            ?? new Models.Settings();

        var now = DateTimeOffset.UtcNow;

        var delegatedItems = await _db.WorkItems
            .Include(w => w.TimeInStatusRecords)
            .Include(w => w.StatusHistories)
            .Where(w => w.Status == "Delegated" && !w.IsDeleted)
            .AsNoTracking()
            .ToListAsync();

        var decayItems = delegatedItems
            .Where(item => _aging.IsDecay(item, now))
            .Select(item => MapToDecayDto(item, settings.DefaultExpectedCadenceDays, now, settings.HoldThresholdDays))
            .OrderByDescending(d => DaysOverdue(d, settings.DefaultExpectedCadenceDays))
            .ToList();

        return decayItems;
    }

    private WorkItemListDto MapToDecayDto(
        Models.WorkItem item,
        int defaultCadenceDays,
        DateTimeOffset now,
        int holdThresholdDays)
    {
        var activeTimeDays = _aging.GetTotalActiveTimeDays(item.TimeInStatusRecords);
        var isOverdueHold = _aging.IsOverdueOnHold(item, now, holdThresholdDays);
        var holdCycles = _aging.GetHoldCycleCount(item.StatusHistories);

        var flags = new List<string> { "DecayDelegation" };
        if (isOverdueHold) flags.Add("OverdueOnHold");

        return new WorkItemListDto(
            item.Id, item.Title, item.SourceOrigin, item.Status, item.Priority,
            item.AssigneeId, item.AssigneeName, item.ExpectedUpdateCadenceDays,
            item.CreatedAt,
            item.LastUpdateLoggedAt,
            _aging.GetTotalLifecycleDays(item),
            activeTimeDays,
            _aging.GetTimeInCurrentStatusDays(item, item.TimeInStatusRecords),
            holdCycles,
            _aging.GetDaysSinceLastUpdate(item),
            true,   // IsDecay
            isOverdueHold,
            [.. flags],
            _aging.GetAgingBand(activeTimeDays),
            item.ClosureNote,
            item.DueDate
        );
    }

    private int DaysOverdue(WorkItemListDto dto, int defaultCadenceDays)
    {
        var cadence = dto.ExpectedUpdateCadenceDays ?? defaultCadenceDays;
        return (dto.DaysSinceLastUpdate ?? 0) - cadence;
    }
}
