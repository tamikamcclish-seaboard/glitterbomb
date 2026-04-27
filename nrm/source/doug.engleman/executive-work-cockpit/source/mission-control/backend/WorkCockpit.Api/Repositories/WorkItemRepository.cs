using Microsoft.EntityFrameworkCore;
using WorkCockpit.Api.Data;
using WorkCockpit.Api.Models;

namespace WorkCockpit.Api.Repositories;

/// <summary>
/// Thin EF Core repository for WorkItem. Applies the global IsDeleted soft-delete filter
/// automatically via the DbContext query filter defined in WorkCockpitDbContext.
/// Business logic stays in WorkItemService; this layer handles pure data access.
/// </summary>
public class WorkItemRepository
{
    private readonly WorkCockpitDbContext _db;

    public WorkItemRepository(WorkCockpitDbContext db) => _db = db;

    public async Task<IReadOnlyList<WorkItem>> GetAllAsync(
        string? status = null,
        string? priority = null,
        CancellationToken ct = default)
    {
        var query = _db.WorkItems
            .Include(w => w.TimeInStatusRecords)
            .Include(w => w.StatusHistories)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(w => w.Status == status);

        if (!string.IsNullOrWhiteSpace(priority))
            query = query.Where(w => w.Priority == priority);

        return await query.ToListAsync(ct);
    }

    public async Task<WorkItem?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => await _db.WorkItems
            .Include(w => w.TimeInStatusRecords)
            .Include(w => w.StatusHistories)
            .Include(w => w.UpdateLog.OrderByDescending(u => u.CreatedAt))
            .AsNoTracking()
            .FirstOrDefaultAsync(w => w.Id == id, ct);

    public async Task<WorkItem> CreateAsync(WorkItem item, CancellationToken ct = default)
    {
        _db.WorkItems.Add(item);
        await _db.SaveChangesAsync(ct);
        return item;
    }

    public async Task UpdateAsync(WorkItem item, CancellationToken ct = default)
    {
        _db.WorkItems.Update(item);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<bool> SoftDeleteAsync(Guid id, string deletedByUserId, CancellationToken ct = default)
    {
        var item = await _db.WorkItems.FindAsync([id], ct);
        if (item == null) return false;

        item.IsDeleted = true;
        item.DeletedAt = DateTimeOffset.UtcNow;
        item.DeletedByUserId = deletedByUserId;
        await _db.SaveChangesAsync(ct);
        return true;
    }
}
