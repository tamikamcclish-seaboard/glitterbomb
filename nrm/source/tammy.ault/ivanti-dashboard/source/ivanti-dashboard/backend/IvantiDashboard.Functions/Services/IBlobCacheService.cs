namespace IvantiDashboard.Functions.Services;

using IvantiDashboard.Functions.Models;

public interface IBlobCacheService
{
    Task<DashboardData?> ReadDashboardDataAsync(CancellationToken ct = default);
    Task WriteDashboardDataAsync(DashboardData data, CancellationToken ct = default);
    Task<RefreshStatus?> ReadRefreshStatusAsync(CancellationToken ct = default);
    Task WriteRefreshStatusAsync(RefreshStatus status, CancellationToken ct = default);
}
