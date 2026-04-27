using GuymonVisitorApi.Data;
using GuymonVisitorApi.Data.Entities;
using GuymonVisitorApi.Models;
using Microsoft.EntityFrameworkCore;
using System.Text;

namespace GuymonVisitorApi.Services;

public class VisitorService : IVisitorService
{
    private readonly AppDbContext _db;
    private readonly INotificationService _notification;

    public VisitorService(AppDbContext db, INotificationService notification)
    {
        _db = db;
        _notification = notification;
    }

    public async Task<VisitorResponse> CreateAsync(VisitorCreateRequest request)
    {
        var now = DateTime.UtcNow;
        var visitor = new Visitor
        {
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            Company = request.Company.Trim(),
            PurposeId = request.PurposeId,
            HostContactId = request.HostContactId,
            SignInDate = DateOnly.FromDateTime(now),
            SignInTime = TimeOnly.FromDateTime(now),
            NotificationStatus = "Pending",
            CreatedAt = now
        };

        _db.Visitors.Add(visitor);
        await _db.SaveChangesAsync();

        // Fire notification (best-effort)
        try
        {
            await _notification.SendArrivalNotificationAsync(visitor);
        }
        catch
        {
            // Don't fail the sign-in if notification fails
            visitor.NotificationStatus = "Failed";
            await _db.SaveChangesAsync();
        }

        // Reload with nav properties
        await _db.Entry(visitor).Reference(v => v.Purpose).LoadAsync();
        await _db.Entry(visitor).Reference(v => v.HostContact).LoadAsync();

        return MapToResponse(visitor);
    }

    public async Task<List<VisitorResponse>> GetTodayAsync(string? search)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var query = _db.Visitors
            .Include(v => v.Purpose)
            .Include(v => v.HostContact)
            .Where(v => v.SignInDate == today);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(v =>
                v.FirstName.ToLower().Contains(s) ||
                v.LastName.ToLower().Contains(s) ||
                v.Company.ToLower().Contains(s));
        }

        var visitors = await query
            .OrderByDescending(v => v.SignInTime)
            .ToListAsync();

        return visitors.Select(MapToResponse).ToList();
    }

    public async Task<PagedResult<VisitorResponse>> SearchAsync(
        DateOnly? from, DateOnly? to, string? search,
        int? purposeId, int? hostContactId, int page, int pageSize)
    {
        var query = _db.Visitors
            .Include(v => v.Purpose)
            .Include(v => v.HostContact)
            .AsQueryable();

        if (from.HasValue) query = query.Where(v => v.SignInDate >= from.Value);
        if (to.HasValue) query = query.Where(v => v.SignInDate <= to.Value);
        if (purposeId.HasValue) query = query.Where(v => v.PurposeId == purposeId.Value);
        if (hostContactId.HasValue) query = query.Where(v => v.HostContactId == hostContactId.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(v =>
                v.FirstName.ToLower().Contains(s) ||
                v.LastName.ToLower().Contains(s) ||
                v.Company.ToLower().Contains(s));
        }

        var total = await query.CountAsync();
        var items = await query
            .OrderByDescending(v => v.SignInDate)
            .ThenByDescending(v => v.SignInTime)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PagedResult<VisitorResponse>
        {
            Items = items.Select(MapToResponse).ToList(),
            Total = total,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<string> ExportCsvAsync(
        DateOnly? from, DateOnly? to, string? search,
        int? purposeId, int? hostContactId)
    {
        var query = _db.Visitors
            .Include(v => v.Purpose)
            .Include(v => v.HostContact)
            .AsQueryable();

        if (from.HasValue) query = query.Where(v => v.SignInDate >= from.Value);
        if (to.HasValue) query = query.Where(v => v.SignInDate <= to.Value);
        if (purposeId.HasValue) query = query.Where(v => v.PurposeId == purposeId.Value);
        if (hostContactId.HasValue) query = query.Where(v => v.HostContactId == hostContactId.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(v =>
                v.FirstName.ToLower().Contains(s) ||
                v.LastName.ToLower().Contains(s) ||
                v.Company.ToLower().Contains(s));
        }

        var visitors = await query
            .OrderByDescending(v => v.SignInDate)
            .ThenByDescending(v => v.SignInTime)
            .ToListAsync();

        var sb = new StringBuilder();
        sb.AppendLine("Id,FirstName,LastName,Company,Purpose,Host,HostEmail,Date,Time,NotificationStatus");

        foreach (var v in visitors)
        {
            sb.AppendLine(string.Join(",",
                v.Id,
                CsvEscape(v.FirstName),
                CsvEscape(v.LastName),
                CsvEscape(v.Company),
                CsvEscape(v.Purpose?.Name ?? ""),
                CsvEscape(v.HostContact?.FullName ?? ""),
                CsvEscape(v.HostContact?.Email ?? ""),
                v.SignInDate.ToString("yyyy-MM-dd"),
                v.SignInTime.ToString("HH:mm:ss"),
                v.NotificationStatus));
        }

        return sb.ToString();
    }

    private static VisitorResponse MapToResponse(Visitor v) => new()
    {
        Id = v.Id,
        FirstName = v.FirstName,
        LastName = v.LastName,
        Company = v.Company,
        PurposeName = v.Purpose?.Name ?? "",
        HostContactName = v.HostContact?.FullName ?? "",
        HostContactEmail = v.HostContact?.Email ?? "",
        SignInDate = v.SignInDate,
        SignInTime = v.SignInTime,
        NotificationStatus = v.NotificationStatus
    };

    private static string CsvEscape(string value) =>
        value.Contains(',') || value.Contains('"') || value.Contains('\n')
            ? $"\"{value.Replace("\"", "\"\"")}\""
            : value;
}
