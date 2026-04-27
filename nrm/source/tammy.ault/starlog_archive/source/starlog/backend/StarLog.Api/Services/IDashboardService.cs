using StarLog.Api.DTOs.Dashboard;

namespace StarLog.Api.Services;

public interface IDashboardService
{
    Task<PersonalDashboardDto> GetPersonalDashboardAsync(int userId, DateOnly weekStart);
    Task<TeamDashboardDto> GetTeamDashboardAsync(int requesterId, string role, DateOnly weekStart);
}
