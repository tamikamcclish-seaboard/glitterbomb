using GuymonVisitorApi.Models;

namespace GuymonVisitorApi.Services;

public interface IVisitorService
{
    Task<VisitorResponse> CreateAsync(VisitorCreateRequest request);
    Task<List<VisitorResponse>> GetTodayAsync(string? search);
    Task<PagedResult<VisitorResponse>> SearchAsync(
        DateOnly? from, DateOnly? to, string? search,
        int? purposeId, int? hostContactId, int page, int pageSize);
    Task<string> ExportCsvAsync(
        DateOnly? from, DateOnly? to, string? search,
        int? purposeId, int? hostContactId);
}
