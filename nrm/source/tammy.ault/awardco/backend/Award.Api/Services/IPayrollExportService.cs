using Award.Api.DTOs.Employees;
using Award.Api.DTOs.Payroll;

namespace Award.Api.Services;

public interface IPayrollExportService
{
    Task<PayrollExportListDto> TriggerExportAsync(string targetSystem);
    Task<PagedResult<PayrollExportListDto>> GetExportsAsync(int page, int pageSize);
    Task<PayrollExportDetailDto?> GetExportByIdAsync(int id);
    Task<byte[]?> DownloadExportAsync(int id, string format);
}
