using StarLog.Api.DTOs.Reports;
using StarLog.Api.Models;

namespace StarLog.Api.Repositories;

public interface IReportRepository
{
    Task<List<TimeEntryLine>> GetFilteredTimeEntryLinesAsync(ReportFilterDto filter, List<int>? scopedUserIds);
    Task<List<TimeEntry>> GetUtilizationDataAsync(ReportFilterDto filter, List<int>? scopedUserIds);
}
