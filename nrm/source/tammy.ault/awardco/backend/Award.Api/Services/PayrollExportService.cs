using System.Globalization;
using System.Text;
using Award.Api.Data;
using Award.Api.DTOs.Employees;
using Award.Api.DTOs.Payroll;
using Award.Api.Models;
using CsvHelper;
using CsvHelper.Configuration;
using ClosedXML.Excel;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Award.Api.Services;

public class PayrollExportService : IPayrollExportService
{
    private readonly AwardDbContext _db;
    private readonly ILogger<PayrollExportService> _logger;

    public PayrollExportService(AwardDbContext db, ILogger<PayrollExportService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<PayrollExportListDto> TriggerExportAsync(string targetSystem)
    {
        if (!Enum.TryParse<ExportTargetSystem>(targetSystem, out var target))
            target = ExportTargetSystem.ADP;

        var export = new PayrollExport
        {
            TargetSystem = target,
            ExportMethod = ExportMethod.ManualCSV,
            Status = ExportStatus.InProgress,
            StartedAt = DateTime.UtcNow
        };
        _db.PayrollExports.Add(export);
        await _db.SaveChangesAsync();

        try
        {
            // Get finalized rewards not yet exported
            var rewards = await _db.RewardTransactions
                .Where(r => r.Status == RewardStatus.Selected || r.Status == RewardStatus.Finalized)
                .Where(r => !r.PayrollExportLines.Any(l => l.Status == ExportLineStatus.Included))
                .ToListAsync();

            foreach (var reward in rewards)
            {
                var line = new PayrollExportLine
                {
                    PayrollExportId = export.Id,
                    RewardTransactionId = reward.Id,
                    Status = ExportLineStatus.Included
                };
                _db.PayrollExportLines.Add(line);

                reward.Status = RewardStatus.ExportedToPayroll;
                reward.FinalizedAt = DateTime.UtcNow;
            }

            export.TransactionCount = rewards.Count;
            export.TotalAmount = rewards.Sum(r => r.MonetaryAmount);
            export.Status = ExportStatus.Completed;
            export.CompletedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync();

            _logger.LogInformation("Payroll export {Id} completed: {Count} transactions, ${Amount}",
                export.Id, rewards.Count, export.TotalAmount);
        }
        catch (Exception ex)
        {
            export.Status = ExportStatus.Failed;
            export.ErrorMessage = ex.Message;
            export.CompletedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            _logger.LogError(ex, "Payroll export {Id} failed", export.Id);
        }

        return new PayrollExportListDto(
            export.Id, export.TargetSystem.ToString(), export.ExportMethod.ToString(),
            export.Status.ToString(), export.TransactionCount, export.TotalAmount,
            export.StartedAt, export.CompletedAt, export.ErrorMessage);
    }

    public async Task<PagedResult<PayrollExportListDto>> GetExportsAsync(int page, int pageSize)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var totalCount = await _db.PayrollExports.CountAsync();

        var items = await _db.PayrollExports
            .OrderByDescending(e => e.StartedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(e => new PayrollExportListDto(
                e.Id, e.TargetSystem.ToString(), e.ExportMethod.ToString(),
                e.Status.ToString(), e.TransactionCount, e.TotalAmount,
                e.StartedAt, e.CompletedAt, e.ErrorMessage
            ))
            .ToListAsync();

        return new PagedResult<PayrollExportListDto>(items, totalCount, page, pageSize);
    }

    public async Task<PayrollExportDetailDto?> GetExportByIdAsync(int id)
    {
        var export = await _db.PayrollExports
            .Include(e => e.Lines)
                .ThenInclude(l => l.RewardTransaction)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (export == null) return null;

        var lines = export.Lines.Select(l => new PayrollExportLineDto(
            l.Id, l.RewardTransactionId,
            l.RewardTransaction.EmployeeName,
            l.RewardTransaction.AdpEmployeeId,
            l.RewardTransaction.FileNumber,
            l.RewardTransaction.MonetaryAmount,
            l.RewardTransaction.CostCenter,
            l.RewardTransaction.PayGroup,
            l.Status.ToString(), l.ErrorMessage
        )).ToList();

        return new PayrollExportDetailDto(
            export.Id, export.TargetSystem.ToString(), export.ExportMethod.ToString(),
            export.Status.ToString(), export.TransactionCount, export.TotalAmount,
            export.FilePath, export.StartedAt, export.CompletedAt, export.ErrorMessage, lines);
    }

    public async Task<byte[]?> DownloadExportAsync(int id, string format)
    {
        var export = await _db.PayrollExports
            .Include(e => e.Lines)
                .ThenInclude(l => l.RewardTransaction)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (export == null) return null;

        var records = export.Lines
            .Where(l => l.Status == ExportLineStatus.Included)
            .Select(l => new PayrollExportRecord
            {
                EmployeeName = l.RewardTransaction.EmployeeName,
                AdpEmployeeId = l.RewardTransaction.AdpEmployeeId,
                FileNumber = l.RewardTransaction.FileNumber,
                DateGiftReceived = l.RewardTransaction.DateGiftReceived?.ToString("yyyy-MM-dd") ?? "",
                MonetaryAmount = l.RewardTransaction.MonetaryAmount,
                GiftType = l.RewardTransaction.GiftType?.ToString() ?? "",
                GiftDetails = l.RewardTransaction.GiftDetails ?? "",
                CostCenter = l.RewardTransaction.CostCenter,
                PayGroup = l.RewardTransaction.PayGroup
            })
            .ToList();

        return format.ToLower() == "xlsx" ? GenerateExcel(records) : GenerateCsv(records);
    }

    private static byte[] GenerateCsv(List<PayrollExportRecord> records)
    {
        using var ms = new MemoryStream();
        using var writer = new StreamWriter(ms, Encoding.UTF8);
        using var csv = new CsvWriter(writer, CultureInfo.InvariantCulture);
        csv.WriteRecords(records);
        writer.Flush();
        return ms.ToArray();
    }

    private static byte[] GenerateExcel(List<PayrollExportRecord> records)
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add("Payroll Export");

        worksheet.Cell(1, 1).Value = "Employee Name";
        worksheet.Cell(1, 2).Value = "ADP Employee ID";
        worksheet.Cell(1, 3).Value = "File Number";
        worksheet.Cell(1, 4).Value = "Date Gift Received";
        worksheet.Cell(1, 5).Value = "Monetary Amount";
        worksheet.Cell(1, 6).Value = "Gift Type";
        worksheet.Cell(1, 7).Value = "Gift Details";
        worksheet.Cell(1, 8).Value = "Cost Center";
        worksheet.Cell(1, 9).Value = "Pay Group";

        for (int i = 0; i < records.Count; i++)
        {
            var r = records[i];
            worksheet.Cell(i + 2, 1).Value = SanitizeCellValue(r.EmployeeName);
            worksheet.Cell(i + 2, 2).Value = SanitizeCellValue(r.AdpEmployeeId);
            worksheet.Cell(i + 2, 3).Value = SanitizeCellValue(r.FileNumber);
            worksheet.Cell(i + 2, 4).Value = SanitizeCellValue(r.DateGiftReceived);
            worksheet.Cell(i + 2, 5).Value = r.MonetaryAmount;
            worksheet.Cell(i + 2, 6).Value = SanitizeCellValue(r.GiftType);
            worksheet.Cell(i + 2, 7).Value = SanitizeCellValue(r.GiftDetails);
            worksheet.Cell(i + 2, 8).Value = SanitizeCellValue(r.CostCenter);
            worksheet.Cell(i + 2, 9).Value = SanitizeCellValue(r.PayGroup);
        }

        worksheet.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        workbook.SaveAs(ms);
        return ms.ToArray();
    }

    /// <summary>
    /// Prevents CSV/formula injection by prefixing dangerous characters with a single quote.
    /// </summary>
    private static string SanitizeCellValue(string value)
    {
        if (string.IsNullOrEmpty(value)) return value;
        var firstChar = value[0];
        if (firstChar is '=' or '+' or '-' or '@' or '\t' or '\r' or '\n')
            return "'" + value;
        return value;
    }
}

internal class PayrollExportRecord
{
    public string EmployeeName { get; set; } = "";
    public string AdpEmployeeId { get; set; } = "";
    public string FileNumber { get; set; } = "";
    public string DateGiftReceived { get; set; } = "";
    public decimal MonetaryAmount { get; set; }
    public string GiftType { get; set; } = "";
    public string GiftDetails { get; set; } = "";
    public string CostCenter { get; set; } = "";
    public string PayGroup { get; set; } = "";
}
