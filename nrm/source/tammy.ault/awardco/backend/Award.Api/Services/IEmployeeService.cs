using Award.Api.DTOs.Employees;

namespace Award.Api.Services;

public interface IEmployeeService
{
    Task<PagedResult<EmployeeListDto>> GetEmployeesAsync(EmployeeFilterDto filter);
    Task<EmployeeDetailDto?> GetEmployeeByIdAsync(int id);
    Task<SyncStatusDto> GetSyncStatusAsync();
}
