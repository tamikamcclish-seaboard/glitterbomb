using Award.Api.Data;
using Award.Api.DTOs.Employees;
using Award.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Award.Api.Services;

public class EmployeeService : IEmployeeService
{
    private readonly AwardDbContext _db;

    public EmployeeService(AwardDbContext db)
    {
        _db = db;
    }

    public async Task<PagedResult<EmployeeListDto>> GetEmployeesAsync(EmployeeFilterDto filter)
    {
        var query = _db.Employees
            .Include(e => e.Manager)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(filter.CostCenter))
            query = query.Where(e => e.CostCenter == filter.CostCenter);

        if (filter.HasCompanyEmail.HasValue)
            query = query.Where(e => e.HasCompanyEmail == filter.HasCompanyEmail.Value);

        if (filter.IsActive.HasValue)
            query = query.Where(e => e.IsActive == filter.IsActive.Value);

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var search = filter.Search.Trim().ToLower();
            query = query.Where(e =>
                e.FirstName.ToLower().Contains(search) ||
                e.LastName.ToLower().Contains(search) ||
                (e.Email != null && e.Email.ToLower().Contains(search)) ||
                e.AdpEmployeeId.ToLower().Contains(search) ||
                e.FileNumber.ToLower().Contains(search));
        }

        var totalCount = await query.CountAsync();

        var page = Math.Max(1, filter.Page);
        var pageSize = Math.Clamp(filter.PageSize, 1, 100);

        var items = await query
            .OrderBy(e => e.LastName)
            .ThenBy(e => e.FirstName)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(e => new EmployeeListDto(
                e.Id,
                e.AdpEmployeeId,
                e.FileNumber,
                e.FirstName,
                e.LastName,
                e.FirstName + " " + e.LastName,
                e.Email,
                e.HasCompanyEmail,
                e.CostCenter,
                e.PayGroup,
                e.IsActive,
                e.HireDate,
                e.BirthDate,
                e.Manager != null ? e.Manager.FirstName + " " + e.Manager.LastName : null,
                e.LastSyncedAt
            ))
            .ToListAsync();

        return new PagedResult<EmployeeListDto>(items, totalCount, page, pageSize);
    }

    public async Task<EmployeeDetailDto?> GetEmployeeByIdAsync(int id)
    {
        return await _db.Employees
            .Include(e => e.Manager)
            .Where(e => e.Id == id)
            .Select(e => new EmployeeDetailDto(
                e.Id,
                e.AdpEmployeeId,
                e.FileNumber,
                e.FirstName,
                e.LastName,
                e.FirstName + " " + e.LastName,
                e.Email,
                e.HasCompanyEmail,
                e.CostCenter,
                e.PayGroup,
                e.ManagerId,
                e.Manager != null ? e.Manager.FirstName + " " + e.Manager.LastName : null,
                e.IsActive,
                e.EntraObjectId,
                e.HireDate,
                e.BirthDate,
                e.CreatedAt,
                e.UpdatedAt,
                e.LastSyncedAt,
                e.RecognitionEvents.Count,
                e.RewardTransactions.Count
            ))
            .FirstOrDefaultAsync();
    }

    public async Task<SyncStatusDto> GetSyncStatusAsync()
    {
        var lastSync = await _db.IntegrationLogs
            .Where(l => l.IntegrationType == IntegrationType.ADPSync)
            .OrderByDescending(l => l.StartedAt)
            .FirstOrDefaultAsync();

        if (lastSync == null)
            return new SyncStatusDto("NeverRun", null, null, null);

        return new SyncStatusDto(
            lastSync.Status.ToString(),
            lastSync.CompletedAt ?? lastSync.StartedAt,
            lastSync.RecordCount,
            lastSync.ErrorMessage
        );
    }
}
