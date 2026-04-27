using System.Globalization;
using System.Text;
using Award.Api.Data;
using Award.Api.Models;
using CsvHelper;
using ClosedXML.Excel;
using Microsoft.EntityFrameworkCore;

namespace Award.Api.Services;

public interface IReportService
{
    Task<OperationalReportDto> GetOperationalReportAsync(ReportFilterDto filter);
    Task<FinancialReportDto> GetFinancialReportAsync(ReportFilterDto filter);
    Task<ComplianceReportDto> GetComplianceReportAsync(ReportFilterDto filter);
    Task<MetricsDto> GetMetricsAsync();
    Task<byte[]> ExportReportAsync(string reportType, string format, ReportFilterDto filter);
}

public record ReportFilterDto
{
    public DateTime? DateFrom { get; init; }
    public DateTime? DateTo { get; init; }
    public string? CostCenter { get; init; }
    public string? EventType { get; init; }
}

public record OperationalReportDto(
    int UpcomingEventsCount,
    IReadOnlyList<EventTypeBreakdown> EventsByType,
    IReadOnlyList<RewardSelectionBreakdown> RewardSelections,
    IntegrationStatusDto IntegrationStatus
);

public record EventTypeBreakdown(string EventType, int Count);
public record RewardSelectionBreakdown(string GiftType, int Count, decimal TotalAmount);

public record FinancialReportDto(
    IReadOnlyList<BudgetUtilizationItem> BudgetUtilization,
    IReadOnlyList<SpendingTrendItem> SpendingTrend,
    IReadOnlyList<MilestoneAvgReward> AvgRewardByMilestone
);

public record BudgetUtilizationItem(string CostCenter, decimal Budget, decimal Spent, decimal Utilization);
public record SpendingTrendItem(string Month, decimal Amount, int Count);
public record MilestoneAvgReward(int Year, decimal AvgAmount, int Count);

public record ComplianceReportDto(
    IReadOnlyList<ComplianceRecordDto> Records,
    int TotalCount
);

public record ComplianceRecordDto(
    int RewardId,
    string EmployeeName,
    string AdpEmployeeId,
    string FileNumber,
    DateTime? DateGiftReceived,
    decimal MonetaryAmount,
    string? GiftType,
    string? GiftDetails,
    string CostCenter,
    string PayGroup,
    string Status,
    bool ExportedToPayroll
);

public record MetricsDto(
    decimal EventsPerMonth,
    IReadOnlyList<RewardSelectionBreakdown> SelectionBreakdown,
    decimal BudgetUtilizationPercent,
    decimal CostPerEvent,
    decimal ClaimRatePercent
);

public class ReportService : IReportService
{
    private readonly AwardDbContext _db;
    private readonly IIntegrationStatusService _integrationStatus;

    public ReportService(AwardDbContext db, IIntegrationStatusService integrationStatus)
    {
        _db = db;
        _integrationStatus = integrationStatus;
    }

    public async Task<OperationalReportDto> GetOperationalReportAsync(ReportFilterDto filter)
    {
        var query = ApplyEventFilter(_db.RecognitionEvents.AsQueryable(), filter);

        var eventsByType = await query
            .GroupBy(e => e.EventType)
            .Select(g => new EventTypeBreakdown(g.Key.ToString(), g.Count()))
            .ToListAsync();

        var rewardSelections = await _db.RewardTransactions
            .Where(r => r.GiftType.HasValue)
            .GroupBy(r => r.GiftType!.Value)
            .Select(g => new RewardSelectionBreakdown(g.Key.ToString(), g.Count(), g.Sum(r => r.MonetaryAmount)))
            .ToListAsync();

        var upcomingCount = await _db.RecognitionEvents
            .CountAsync(e => e.EventDate >= DateTime.UtcNow && e.EventDate <= DateTime.UtcNow.AddDays(30));

        var integrationStatus = await _integrationStatus.GetStatusAsync();

        return new OperationalReportDto(upcomingCount, eventsByType, rewardSelections, integrationStatus);
    }

    public async Task<FinancialReportDto> GetFinancialReportAsync(ReportFilterDto filter)
    {
        var budgetUtilization = await _db.BudgetAllocations
            .Where(b => b.IsActive)
            .Select(b => new BudgetUtilizationItem(
                b.CostCenter, b.AnnualBudget, b.SpentToDate,
                b.AnnualBudget > 0 ? Math.Round(b.SpentToDate / b.AnnualBudget * 100, 1) : 0
            ))
            .ToListAsync();

        var sixMonthsAgo = DateTime.UtcNow.AddMonths(-6);
        var spending = await _db.RewardTransactions
            .Where(r => r.SelectedAt.HasValue && r.SelectedAt >= sixMonthsAgo)
            .ToListAsync();

        var spendingTrend = spending
            .GroupBy(r => r.SelectedAt!.Value.ToString("yyyy-MM"))
            .Select(g => new SpendingTrendItem(g.Key, g.Sum(r => r.MonetaryAmount), g.Count()))
            .OrderBy(s => s.Month)
            .ToList();

        var avgByMilestone = await _db.RewardTransactions
            .Include(r => r.RecognitionEvent)
            .Where(r => r.RecognitionEvent.EventType == EventType.MilestoneAnniversary && r.RecognitionEvent.YearsOfService.HasValue)
            .ToListAsync();

        var avgRewards = avgByMilestone
            .GroupBy(r => r.RecognitionEvent.YearsOfService!.Value)
            .Select(g => new MilestoneAvgReward(g.Key, Math.Round(g.Average(r => r.MonetaryAmount), 2), g.Count()))
            .OrderBy(a => a.Year)
            .ToList();

        return new FinancialReportDto(budgetUtilization, spendingTrend, avgRewards);
    }

    public async Task<ComplianceReportDto> GetComplianceReportAsync(ReportFilterDto filter)
    {
        var query = _db.RewardTransactions.AsQueryable();

        if (filter.DateFrom.HasValue) query = query.Where(r => r.CreatedAt >= filter.DateFrom.Value);
        if (filter.DateTo.HasValue) query = query.Where(r => r.CreatedAt <= filter.DateTo.Value);
        if (!string.IsNullOrWhiteSpace(filter.CostCenter)) query = query.Where(r => r.CostCenter == filter.CostCenter);

        var totalCount = await query.CountAsync();

        var records = await query
            .OrderByDescending(r => r.CreatedAt)
            .Take(500)
            .Select(r => new ComplianceRecordDto(
                r.Id, r.EmployeeName, r.AdpEmployeeId, r.FileNumber,
                r.DateGiftReceived, r.MonetaryAmount,
                r.GiftType.HasValue ? r.GiftType.Value.ToString() : null,
                r.GiftDetails, r.CostCenter, r.PayGroup, r.Status.ToString(),
                r.Status == RewardStatus.ExportedToPayroll
            ))
            .ToListAsync();

        return new ComplianceReportDto(records, totalCount);
    }

    public async Task<MetricsDto> GetMetricsAsync()
    {
        var threeMonthsAgo = DateTime.UtcNow.AddMonths(-3);
        var monthCount = 3m;

        var eventCount = await _db.RecognitionEvents.CountAsync(e => e.CreatedAt >= threeMonthsAgo);
        var eventsPerMonth = Math.Round(eventCount / monthCount, 1);

        var selections = await _db.RewardTransactions
            .Where(r => r.GiftType.HasValue)
            .GroupBy(r => r.GiftType!.Value)
            .Select(g => new RewardSelectionBreakdown(g.Key.ToString(), g.Count(), g.Sum(r => r.MonetaryAmount)))
            .ToListAsync();

        var budgets = await _db.BudgetAllocations.Where(b => b.IsActive).ToListAsync();
        var totalBudget = budgets.Sum(b => b.AnnualBudget);
        var totalSpent = budgets.Sum(b => b.SpentToDate);
        var utilization = totalBudget > 0 ? Math.Round(totalSpent / totalBudget * 100, 1) : 0m;

        var totalRewards = await _db.RewardTransactions.CountAsync();
        var claimedRewards = await _db.RewardTransactions.CountAsync(r => r.Status != RewardStatus.Pending);
        var claimRate = totalRewards > 0 ? Math.Round((decimal)claimedRewards / totalRewards * 100, 1) : 0m;

        var totalSpending = await _db.RewardTransactions.SumAsync(r => r.MonetaryAmount);
        var totalEvents = await _db.RecognitionEvents.CountAsync();
        var costPerEvent = totalEvents > 0 ? Math.Round(totalSpending / totalEvents, 2) : 0m;

        return new MetricsDto(eventsPerMonth, selections, utilization, costPerEvent, claimRate);
    }

    public async Task<byte[]> ExportReportAsync(string reportType, string format, ReportFilterDto filter)
    {
        var compliance = await GetComplianceReportAsync(filter);

        if (format.ToLower() == "xlsx")
        {
            using var workbook = new XLWorkbook();
            var ws = workbook.Worksheets.Add("Report");
            ws.Cell(1, 1).Value = "Reward ID"; ws.Cell(1, 2).Value = "Employee Name";
            ws.Cell(1, 3).Value = "ADP ID"; ws.Cell(1, 4).Value = "File #";
            ws.Cell(1, 5).Value = "Date"; ws.Cell(1, 6).Value = "Amount";
            ws.Cell(1, 7).Value = "Type"; ws.Cell(1, 8).Value = "Cost Center";
            ws.Cell(1, 9).Value = "Status";

            for (int i = 0; i < compliance.Records.Count; i++)
            {
                var r = compliance.Records[i];
                ws.Cell(i + 2, 1).Value = r.RewardId;
                ws.Cell(i + 2, 2).Value = r.EmployeeName;
                ws.Cell(i + 2, 3).Value = r.AdpEmployeeId;
                ws.Cell(i + 2, 4).Value = r.FileNumber;
                ws.Cell(i + 2, 5).Value = r.DateGiftReceived?.ToString("yyyy-MM-dd") ?? "";
                ws.Cell(i + 2, 6).Value = r.MonetaryAmount;
                ws.Cell(i + 2, 7).Value = r.GiftType ?? "";
                ws.Cell(i + 2, 8).Value = r.CostCenter;
                ws.Cell(i + 2, 9).Value = r.Status;
            }
            ws.Columns().AdjustToContents();

            using var ms = new MemoryStream();
            workbook.SaveAs(ms);
            return ms.ToArray();
        }
        else
        {
            using var ms = new MemoryStream();
            using var writer = new StreamWriter(ms, Encoding.UTF8);
            using var csv = new CsvWriter(writer, CultureInfo.InvariantCulture);
            csv.WriteRecords(compliance.Records);
            writer.Flush();
            return ms.ToArray();
        }
    }

    private static IQueryable<RecognitionEvent> ApplyEventFilter(IQueryable<RecognitionEvent> query, ReportFilterDto filter)
    {
        if (filter.DateFrom.HasValue) query = query.Where(e => e.EventDate >= filter.DateFrom.Value);
        if (filter.DateTo.HasValue) query = query.Where(e => e.EventDate <= filter.DateTo.Value);
        if (!string.IsNullOrWhiteSpace(filter.CostCenter)) query = query.Where(e => e.Employee.CostCenter == filter.CostCenter);
        if (!string.IsNullOrWhiteSpace(filter.EventType) && Enum.TryParse<EventType>(filter.EventType, out var type))
            query = query.Where(e => e.EventType == type);
        return query;
    }
}
