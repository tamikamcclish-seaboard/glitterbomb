using StarLog.Api.DTOs.Users;

namespace StarLog.Api.Services;

public interface IAdSyncService
{
    Task<SyncResultDto> SyncUsersFromAdAsync();
}
