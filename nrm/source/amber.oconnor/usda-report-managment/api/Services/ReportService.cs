using Microsoft.EntityFrameworkCore;
using UsdaReportManagement.Api.Auth;
using UsdaReportManagement.Api.Data;
using UsdaReportManagement.Api.Models;

namespace UsdaReportManagement.Api.Services;

public class ReportService(AppDbContext db) : IReportService
{
    public async Task<IEnumerable<UsdaReport>> GetActiveAsync(CancellationToken ct = default)
        => await db.UsdaReports
            .Where(r => r.Status == "Active")
            .Include(r => r.Inactivation)
            .OrderByDescending(r => r.AddedDate)
            .ToListAsync(ct);

    public async Task<IEnumerable<UsdaReport>> GetInactiveAsync(CancellationToken ct = default)
        => await db.UsdaReports
            .Where(r => r.Status == "Inactive")
            .Include(r => r.Inactivation)
            .OrderByDescending(r => r.Inactivation!.InactivatedDate)
            .ToListAsync(ct);

    public async Task<UsdaReport> AddAsync(
        AddReportRequest request,
        UserIdentity addedBy,
        CancellationToken ct = default)
    {
        var duplicate = await db.UsdaReports
            .AnyAsync(r => r.ReportName.ToUpper() == request.ReportName.ToUpper(), ct);

        if (duplicate)
            throw new DuplicateReportNameException(request.ReportName);

        var count = await db.UsdaReports.CountAsync(ct);
        // Use provided SlugId if given, otherwise auto-generate
        var slugId = !string.IsNullOrWhiteSpace(request.SlugId)
            ? request.SlugId
            : $"{request.ReportProgram}-{Random.Shared.Next(1000, 9999)}";
        var slugNumber = $"#{(count + 1):D4}";

        var report = new UsdaReport
        {
            ReportId = Guid.NewGuid(),
            ReportName = request.ReportName,
            ReportProgram = request.ReportProgram,
            UsdaCategory = request.UsdaCategory,
            SourceUrl = request.SourceUrl,
            Description = request.Description,
            Frequency = request.Frequency,
            DataStartDate = request.DataStartDate,
            Status = "Active",
            AddedDate = DateTimeOffset.UtcNow,
            AddedByUpn = addedBy.Upn,
            AddedByDisplayName = addedBy.DisplayName,
            SlugId = slugId,
            SlugNumber = slugNumber
        };

        db.UsdaReports.Add(report);
        await db.SaveChangesAsync(ct);

        return report;
    }

    public async Task InactivateAsync(
        Guid reportId,
        string reason,
        UserIdentity inactivatedBy,
        CancellationToken ct = default)
    {
        var report = await db.UsdaReports.FindAsync(new object[] { reportId }, ct);

        if (report is null)
            throw new ReportNotFoundException(reportId);

        if (report.Status == "Inactive")
            throw new InvalidOperationException($"Report '{reportId}' is already inactive.");

        using var transaction = await db.Database.BeginTransactionAsync(ct);

        try
        {
            report.Status = "Inactive";

            db.ReportInactivations.Add(new ReportInactivation
            {
                InactivationId = Guid.NewGuid(),
                ReportId = reportId,
                InactivatedDate = DateTimeOffset.UtcNow,
                InactivatedByUpn = inactivatedBy.Upn,
                InactivatedByDisplayName = inactivatedBy.DisplayName,
                Reason = reason
            });

            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }
        catch
        {
            await transaction.RollbackAsync(ct);
            throw;
        }
    }
}
