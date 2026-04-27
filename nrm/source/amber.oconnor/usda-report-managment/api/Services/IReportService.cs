using UsdaReportManagement.Api.Auth;
using UsdaReportManagement.Api.Models;

namespace UsdaReportManagement.Api.Services;

public interface IReportService
{
    Task<IEnumerable<UsdaReport>> GetActiveAsync(CancellationToken ct = default);
    Task<IEnumerable<UsdaReport>> GetInactiveAsync(CancellationToken ct = default);
    Task<UsdaReport> AddAsync(AddReportRequest request, UserIdentity addedBy, CancellationToken ct = default);
    Task InactivateAsync(Guid reportId, string reason, UserIdentity inactivatedBy, CancellationToken ct = default);
}
