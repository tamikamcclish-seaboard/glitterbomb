using DamcoDocTracker.Api.Dtos;

namespace DamcoDocTracker.Api.Services;

public interface IReportService
{
    Task<ReportMetricsDto> GetMetricsAsync();
    Task<NotificationDto> GetAgingNotificationsAsync();
}
