using Award.Api.Data;
using Award.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Award.Api.Services;

public class AdpSyncService : IAdpSyncService
{
    private readonly AwardDbContext _db;
    private readonly IAdpClient _adpClient;
    private readonly ILogger<AdpSyncService> _logger;

    public AdpSyncService(AwardDbContext db, IAdpClient adpClient, ILogger<AdpSyncService> logger)
    {
        _db = db;
        _adpClient = adpClient;
        _logger = logger;
    }

    public async Task<SyncResultDto> SyncEmployeesAsync()
    {
        var startedAt = DateTime.UtcNow;
        var log = new IntegrationLog
        {
            IntegrationType = IntegrationType.ADPSync,
            Status = IntegrationStatus.Started,
            Direction = IntegrationDirection.Inbound,
            StartedAt = startedAt
        };
        _db.IntegrationLogs.Add(log);
        await _db.SaveChangesAsync();

        int created = 0, updated = 0, skipped = 0;

        try
        {
            var adpRecords = await _adpClient.GetEmployeesAsync();
            _logger.LogInformation("ADP returned {Count} employee records", adpRecords.Count);

            // Build a lookup of existing employees by ADP ID
            var existingByAdpId = await _db.Employees
                .ToDictionaryAsync(e => e.AdpEmployeeId);

            // Build a lookup for manager resolution (ADP EmployeeId → internal Id)
            var adpIdToInternalId = existingByAdpId.ToDictionary(
                kvp => kvp.Key,
                kvp => kvp.Value.Id);

            // First pass: upsert employees (without manager)
            foreach (var record in adpRecords)
            {
                if (existingByAdpId.TryGetValue(record.EmployeeId, out var existing))
                {
                    // Update
                    existing.FileNumber = record.FileNumber;
                    existing.FirstName = record.FirstName;
                    existing.LastName = record.LastName;
                    existing.Email = record.Email;
                    existing.BirthDate = record.BirthDate;
                    existing.HireDate = record.HireDate;
                    existing.CostCenter = record.CostCenter;
                    existing.PayGroup = record.PayGroup;
                    existing.HasCompanyEmail = record.HasCompanyEmail;
                    existing.UpdatedAt = DateTime.UtcNow;
                    existing.LastSyncedAt = DateTime.UtcNow;
                    updated++;
                }
                else
                {
                    // Create
                    var employee = new Employee
                    {
                        AdpEmployeeId = record.EmployeeId,
                        FileNumber = record.FileNumber,
                        FirstName = record.FirstName,
                        LastName = record.LastName,
                        Email = record.Email,
                        BirthDate = record.BirthDate,
                        HireDate = record.HireDate,
                        CostCenter = record.CostCenter,
                        PayGroup = record.PayGroup,
                        HasCompanyEmail = record.HasCompanyEmail,
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow,
                        LastSyncedAt = DateTime.UtcNow
                    };
                    _db.Employees.Add(employee);
                    created++;
                }
            }

            await _db.SaveChangesAsync();

            // Rebuild lookup after save (new employees now have IDs)
            var allEmployees = await _db.Employees.ToDictionaryAsync(e => e.AdpEmployeeId);

            // Second pass: resolve manager relationships
            foreach (var record in adpRecords)
            {
                if (!string.IsNullOrEmpty(record.ManagerEmployeeId) &&
                    allEmployees.TryGetValue(record.EmployeeId, out var employee) &&
                    allEmployees.TryGetValue(record.ManagerEmployeeId, out var manager))
                {
                    employee.ManagerId = manager.Id;
                }
            }

            await _db.SaveChangesAsync();

            log.Status = IntegrationStatus.Completed;
            log.RecordCount = adpRecords.Count;
            log.CompletedAt = DateTime.UtcNow;
            log.Details = $"Created: {created}, Updated: {updated}, Skipped: {skipped}";
            await _db.SaveChangesAsync();

            _logger.LogInformation("ADP sync completed. Created: {Created}, Updated: {Updated}", created, updated);

            return new SyncResultDto(
                "Completed", adpRecords.Count, created, updated, skipped,
                null, startedAt, DateTime.UtcNow);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ADP sync failed");

            log.Status = IntegrationStatus.Failed;
            log.ErrorMessage = ex.Message;
            log.CompletedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return new SyncResultDto(
                "Failed", 0, created, updated, skipped,
                ex.Message, startedAt, DateTime.UtcNow);
        }
    }
}
