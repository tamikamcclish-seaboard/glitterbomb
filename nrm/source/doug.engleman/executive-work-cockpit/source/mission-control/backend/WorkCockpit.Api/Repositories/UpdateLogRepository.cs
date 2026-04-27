using Microsoft.EntityFrameworkCore;
using WorkCockpit.Api.Data;
using WorkCockpit.Api.Models;

namespace WorkCockpit.Api.Repositories;

/// <summary>
/// Thin EF Core repository for UpdateLogEntry.
/// Update log entries are immutable after creation (FR-22).
/// This repository exposes only read and create operations.
/// </summary>
public class UpdateLogRepository
{
    private readonly WorkCockpitDbContext _db;

    public UpdateLogRepository(WorkCockpitDbContext db) => _db = db;

    public async Task<IReadOnlyList<UpdateLogEntry>> GetByWorkItemAsync(
        Guid workItemId,
        CancellationToken ct = default)
        => await _db.UpdateLogEntries
            .Where(e => e.WorkItemId == workItemId)
            .OrderByDescending(e => e.CreatedAt)
            .AsNoTracking()
            .ToListAsync(ct);

    public async Task<UpdateLogEntry> CreateAsync(UpdateLogEntry entry, CancellationToken ct = default)
    {
        _db.UpdateLogEntries.Add(entry);
        await _db.SaveChangesAsync(ct);
        return entry;
    }
}
