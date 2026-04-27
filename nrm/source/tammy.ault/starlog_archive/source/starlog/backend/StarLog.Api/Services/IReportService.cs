using StarLog.Api.DTOs.Reports;

namespace StarLog.Api.Services;

public interface IReportService
{
    Task<PagedResultDto<ByResourceReportRow>> GetByResourceReportAsync(ReportFilterDto filter, List<int>? scopedUserIds);
    Task<PagedResultDto<ByProjectReportRow>> GetByProjectReportAsync(ReportFilterDto filter, List<int>? scopedUserIds);
    Task<PagedResultDto<UtilizationReportRow>> GetUtilizationReportAsync(ReportFilterDto filter, List<int>? scopedUserIds);
    Task<List<ByResourceReportRow>> GetAllByResourceReportAsync(ReportFilterDto filter, List<int>? scopedUserIds);
    Task<List<ByProjectReportRow>> GetAllByProjectReportAsync(ReportFilterDto filter, List<int>? scopedUserIds);
    Task<List<UtilizationReportRow>> GetAllUtilizationReportAsync(ReportFilterDto filter, List<int>? scopedUserIds);
}
