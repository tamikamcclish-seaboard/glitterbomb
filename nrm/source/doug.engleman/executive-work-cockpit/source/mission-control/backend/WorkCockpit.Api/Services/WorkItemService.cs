using Microsoft.EntityFrameworkCore;
using WorkCockpit.Api.Data;
using WorkCockpit.Api.DTOs;
using WorkCockpit.Api.Models;

namespace WorkCockpit.Api.Services;

public class WorkItemService
{
    private readonly WorkCockpitDbContext _db;
    private readonly AgingCalculationService _aging;
    private readonly ILogger<WorkItemService> _logger;

    public WorkItemService(WorkCockpitDbContext db, AgingCalculationService aging, ILogger<WorkItemService> logger)
    {
        _db = db;
        _aging = aging;
        _logger = logger;
    }

    public async Task<IEnumerable<WorkItemListDto>> GetAllAsync(
        string? statusFilter, string? priorityFilter, string? flagFilter,
        string? search, string? sort, string userId)
    {
        var now = DateTimeOffset.UtcNow;
        var settings = await _db.Settings.AsNoTracking().FirstOrDefaultAsync()
            ?? new Models.Settings();

        var query = _db.WorkItems
            .Include(w => w.TimeInStatusRecords)
            .Include(w => w.StatusHistories)
            .AsNoTracking();

        if (!string.IsNullOrWhiteSpace(statusFilter))
            query = query.Where(w => w.Status == statusFilter);
        if (!string.IsNullOrWhiteSpace(priorityFilter))
            query = query.Where(w => w.Priority == priorityFilter);
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(w => w.Title.Contains(search) || (w.Description != null && w.Description.Contains(search)));

        var items = await query.ToListAsync();

        var dtos = items.Select(w => MapToListDto(w, now, settings.HoldThresholdDays)).ToList();

        if (!string.IsNullOrWhiteSpace(flagFilter))
        {
            dtos = flagFilter switch
            {
                "blocked"     => dtos.Where(d => d.RiskFlags.Contains("Blocked")).ToList(),
                "decay"       => dtos.Where(d => d.RiskFlags.Contains("DecayDelegation")).ToList(),
                "overdueHold" => dtos.Where(d => d.RiskFlags.Contains("OverdueOnHold")).ToList(),
                _             => dtos
            };
        }

        return sort switch
        {
            "activeTime" => dtos.OrderByDescending(d => d.TotalActiveTimeDays),
            "createdAt"  => dtos.OrderByDescending(d => d.CreatedAt),
            _ => dtos.OrderByDescending(d => RiskScore(d)) // default: risk sort
        };
    }

    public async Task<WorkItemDetailDto?> GetByIdAsync(Guid id)
    {
        var now = DateTimeOffset.UtcNow;
        var settings = await _db.Settings.AsNoTracking().FirstOrDefaultAsync()
            ?? new Models.Settings();

        var item = await _db.WorkItems
            .Include(w => w.TimeInStatusRecords)
            .Include(w => w.StatusHistories)
            .Include(w => w.UpdateLog)     // ordering is handled in MapToDetailDto
            .AsNoTracking()
            .FirstOrDefaultAsync(w => w.Id == id);

        if (item == null) return null;

        return MapToDetailDto(item, now, settings.HoldThresholdDays);
    }

    public async Task<WorkItemDetailDto> CreateAsync(CreateWorkItemDto dto, string userId, string displayName)
    {
        var now = DateTimeOffset.UtcNow;

        var item = new WorkItem
        {
            Id = Guid.NewGuid(),
            Title = dto.Title,
            SourceOrigin = dto.SourceOrigin,
            Status = "New",
            Priority = dto.Priority,
            Description = dto.Description,
            AssigneeId = dto.AssigneeId,
            AssigneeName = dto.AssigneeName,
            ExpectedUpdateCadenceDays = dto.ExpectedUpdateCadenceDays,
            DueDate = dto.DueDate,
            CreatedAt = now,
            CreatedByUserId = userId,
            CreatedByDisplayName = displayName,
            LastModifiedAt = now,
            LastModifiedByUserId = userId
        };

        item.TimeInStatusRecords.Add(new TimeInStatusRecord { WorkItemId = item.Id, Status = "New", StartedAt = now });
        item.UpdateLog.Add(SystemLogEntry(item.Id, "StatusChange", $"Work item created with status New.", userId, displayName, now));

        _db.WorkItems.Add(item);
        await _db.SaveChangesAsync();

        var settings = await _db.Settings.AsNoTracking().FirstOrDefaultAsync()
            ?? new Models.Settings();
        return (await GetByIdAsync(item.Id))!;
    }

    public async Task<WorkItemDetailDto?> UpdateAsync(Guid id, UpdateWorkItemDto dto, string userId, string displayName)
    {
        var item = await _db.WorkItems.FindAsync(id);
        if (item == null) return null;

        var changes = new List<string>();
        if (dto.Title != null && dto.Title != item.Title) { changes.Add($"Title changed to '{dto.Title}'"); item.Title = dto.Title; }
        if (dto.Priority != null && dto.Priority != item.Priority) { changes.Add($"Priority changed to {dto.Priority}"); item.Priority = dto.Priority; }
        if (dto.Description != null && dto.Description != item.Description) { changes.Add("Description updated"); item.Description = dto.Description; }
        if (dto.SourceOrigin != null) item.SourceOrigin = dto.SourceOrigin;
        if (dto.AssigneeId != null) { item.AssigneeId = dto.AssigneeId; item.AssigneeName = dto.AssigneeName; }
        if (dto.ExpectedUpdateCadenceDays.HasValue) item.ExpectedUpdateCadenceDays = dto.ExpectedUpdateCadenceDays;
        if (dto.DueDate.HasValue) { changes.Add($"Due date set to {dto.DueDate.Value:yyyy-MM-dd}"); item.DueDate = dto.DueDate; }

        item.LastModifiedAt = DateTimeOffset.UtcNow;
        item.LastModifiedByUserId = userId;

        if (changes.Count > 0)
        {
            _db.UpdateLogEntries.Add(SystemLogEntry(id, "FieldEdit", string.Join("; ", changes), userId, displayName));
        }

        await _db.SaveChangesAsync();
        return await GetByIdAsync(id);
    }

    public async Task<bool> SoftDeleteAsync(Guid id, string userId)
    {
        var item = await _db.WorkItems.FindAsync(id);
        if (item == null) return false;

        item.IsDeleted = true;
        item.DeletedAt = DateTimeOffset.UtcNow;
        item.DeletedByUserId = userId;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<(WorkItemDetailDto? Result, string? Error)> TransitionAsync(
        Guid id, TransitionDto dto, string userId, string displayName)
    {
        // FindAsync bypasses the global query filter, giving us a cleanly tracked entity
        // for the subsequent UPDATE. We do NOT call LoadAsync for navigation properties
        // because loading child collections into the change tracker appears to interfere
        // with SaveChanges generating valid UPDATE SQL on some EF Core / SQLite combinations.
        var item = await _db.WorkItems.FindAsync(id);
        if (item == null || item.IsDeleted) return (null, null);

        if (!StateMachine.IsValidTransition(item.Status, dto.ToStatus))
            return (null, $"Transition from '{item.Status}' to '{dto.ToStatus}' is not allowed.");

        if (dto.ToStatus.Equals("On Hold", StringComparison.OrdinalIgnoreCase))
        {
            if (string.IsNullOrWhiteSpace(dto.HoldReason) || dto.HoldReason.Trim().Length < 10)
                return (null, "Hold reason is required and must be at least 10 characters.");
            if (dto.HoldReason.Trim().Length > 500)
                return (null, "Hold reason must not exceed 500 characters.");
        }

        var now = DateTimeOffset.UtcNow;
        var fromStatus = item.Status;

        // Close the open TimeInStatusRecord via raw SQL to avoid any change-tracker
        // interference with the parent WorkItem's UPDATE statement.
        await _db.Database.ExecuteSqlInterpolatedAsync($@"
            UPDATE TimeInStatusRecords
            SET    EndedAt = {now},
                   DurationMinutes = DATEDIFF(MINUTE, StartedAt, {now})
            WHERE  WorkItemId = {id}
              AND  Status = {fromStatus}
              AND  EndedAt IS NULL");

        // Build hold snapshot if going On Hold
        string? snapshot = null;
        if (dto.ToStatus.Equals("On Hold", StringComparison.OrdinalIgnoreCase))
        {
            snapshot = System.Text.Json.JsonSerializer.Serialize(new
            {
                item.AssigneeName,
                item.Description,
                item.Priority,
                SnapshotAt = now
            });
        }

        // Add status history via DbSet directly (not via navigation) to avoid
        // loading the StatusHistories collection into the change tracker.
        _db.StatusHistories.Add(new StatusHistory
        {
            WorkItemId = item.Id,
            FromStatus = fromStatus,
            ToStatus = dto.ToStatus,
            TransitionedAt = now,
            TransitionedByUserId = userId,
            HoldReason = dto.HoldReason?.Trim(),
            HoldContextSnapshot = snapshot
        });

        // Start new TimeInStatusRecord via DbSet directly
        _db.TimeInStatusRecords.Add(new TimeInStatusRecord
        {
            WorkItemId = item.Id,
            Status = dto.ToStatus,
            StartedAt = now
        });

        // Update item
        item.Status = dto.ToStatus;
        item.LastModifiedAt = now;
        item.LastModifiedByUserId = userId;

        if (dto.ToStatus.Equals("Delegated", StringComparison.OrdinalIgnoreCase))
        {
            item.DelegatedAt = now;
            item.LastUpdateLoggedAt = now;
        }

        if (dto.ClosureNote != null && StateMachine.IsTerminal(dto.ToStatus))
            item.ClosureNote = dto.ClosureNote;

        // Log entry
        var logText = dto.ToStatus.Equals("On Hold", StringComparison.OrdinalIgnoreCase)
            ? $"Status changed: {fromStatus} → {dto.ToStatus}. Hold reason: {dto.HoldReason?.Trim()}"
            : $"Status changed: {fromStatus} → {dto.ToStatus}.";

        var entryType = dto.ToStatus.Equals("On Hold", StringComparison.OrdinalIgnoreCase) ? "HoldSet"
            : fromStatus.Equals("On Hold", StringComparison.OrdinalIgnoreCase) ? "HoldResumed"
            : dto.ToStatus.Equals("Delegated", StringComparison.OrdinalIgnoreCase) ? "DelegationSet"
            : "StatusChange";

        _db.UpdateLogEntries.Add(SystemLogEntry(item.Id, entryType, logText, userId, displayName, now));

        await _db.SaveChangesAsync();
        return (await GetByIdAsync(item.Id), null);
    }

    public async Task<UpdateLogEntryDto?> LogUpdateAsync(Guid id, CreateUpdateDto dto, string userId, string displayName)
    {
        var item = await _db.WorkItems.FindAsync(id);
        if (item == null) return null;

        var now = DateTimeOffset.UtcNow;
        item.LastUpdateLoggedAt = now;
        item.LastModifiedAt = now;
        item.LastModifiedByUserId = userId;

        var entry = new UpdateLogEntry
        {
            WorkItemId = id,
            EntryType = "UserUpdate",
            EntryText = dto.EntryText,
            AuthorUserId = userId,
            AuthorDisplayName = displayName,
            CreatedAt = now
        };
        _db.UpdateLogEntries.Add(entry);
        await _db.SaveChangesAsync();

        // If status change was also requested, do that separately
        if (!string.IsNullOrWhiteSpace(dto.ToStatus))
            await TransitionAsync(id, new TransitionDto(dto.ToStatus, null, null), userId, displayName);

        return new UpdateLogEntryDto(entry.Id, entry.EntryType, entry.EntryText, entry.AuthorUserId, entry.AuthorDisplayName, entry.CreatedAt);
    }

    public async Task<UpdateLogEntryDto?> NudgeAsync(Guid id, NudgeDto dto, string userId, string displayName)
    {
        var item = await _db.WorkItems.FindAsync(id);
        if (item == null) return null;

        var msg = string.IsNullOrWhiteSpace(dto.Message)
            ? "An update is needed on this item."
            : dto.Message;

        var now = DateTimeOffset.UtcNow;
        var entry = new UpdateLogEntry
        {
            WorkItemId = id,
            EntryType = "NudgeSent",
            EntryText = $"Nudge sent by {displayName}: {msg}",
            AuthorUserId = userId,
            AuthorDisplayName = displayName,
            CreatedAt = now
        };
        _db.UpdateLogEntries.Add(entry);
        await _db.SaveChangesAsync();

        return new UpdateLogEntryDto(entry.Id, entry.EntryType, entry.EntryText, entry.AuthorUserId, entry.AuthorDisplayName, entry.CreatedAt);
    }

    // ── Mapping helpers ──────────────────────────────────────────────

    private WorkItemListDto MapToListDto(WorkItem item, DateTimeOffset now, int holdThresholdDays)
    {
        var activeTimeDays = _aging.GetTotalActiveTimeDays(item.TimeInStatusRecords);
        var isDecay = _aging.IsDecay(item, now);
        var isOverdueHold = _aging.IsOverdueOnHold(item, now, holdThresholdDays);
        var holdCycles = _aging.GetHoldCycleCount(item.StatusHistories);

        var flags = new List<string>();
        if (item.Status.Equals("Blocked", StringComparison.OrdinalIgnoreCase)) flags.Add("Blocked");
        if (isDecay) flags.Add("DecayDelegation");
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
            isDecay, isOverdueHold,
            [.. flags],
            _aging.GetAgingBand(activeTimeDays),
            item.ClosureNote,
            item.DueDate
        );
    }

    private WorkItemDetailDto MapToDetailDto(WorkItem item, DateTimeOffset now, int holdThresholdDays)
    {
        var listDto = MapToListDto(item, now, holdThresholdDays);
        return new WorkItemDetailDto(
            listDto.Id, listDto.Title, listDto.SourceOrigin, listDto.Status, listDto.Priority,
            item.Description, listDto.AssigneeId, listDto.AssigneeName, listDto.ExpectedUpdateCadenceDays,
            listDto.CreatedAt, listDto.LastUpdateLoggedAt, item.CreatedByDisplayName ?? string.Empty,
            listDto.TotalLifecycleDays, listDto.TotalActiveTimeDays,
            listDto.TimeInCurrentStatusDays, listDto.HoldCycleCount,
            listDto.DaysSinceLastUpdate, listDto.IsDecay, listDto.IsOverdueOnHold,
            listDto.RiskFlags, listDto.AgingBand, listDto.ClosureNote,
            listDto.DueDate,
            item.DelegatedAt,
            item.UpdateLog.OrderByDescending(u => u.CreatedAt).Select(u =>
                new UpdateLogEntryDto(u.Id, u.EntryType, u.EntryText, u.AuthorUserId, u.AuthorDisplayName, u.CreatedAt)),
            item.StatusHistories.OrderByDescending(s => s.TransitionedAt).Select(s =>
                new StatusHistoryDto(s.Id, s.FromStatus, s.ToStatus, s.TransitionedAt, s.TransitionedByUserId, s.HoldReason, s.HoldContextSnapshot))
        );
    }

    private static UpdateLogEntry SystemLogEntry(Guid workItemId, string entryType, string text,
        string userId, string displayName, DateTimeOffset? at = null)
        => new()
        {
            WorkItemId = workItemId,
            EntryType = entryType,
            EntryText = text,
            AuthorUserId = userId,
            AuthorDisplayName = displayName,
            CreatedAt = at ?? DateTimeOffset.UtcNow
        };

    private static int RiskScore(WorkItemListDto d)
    {
        int s = 0;
        if (d.RiskFlags.Contains("Blocked"))         s += 1000;
        if (d.RiskFlags.Contains("DecayDelegation")) s += 500;
        if (d.RiskFlags.Contains("OverdueOnHold"))   s += 400;
        if (d.Priority == "High")                    s += 100;
        s += d.TotalActiveTimeDays;
        return s;
    }
}
