using StarLog.Api.Models;

namespace StarLog.Api.Repositories;

public interface IUserTaskPreferenceRepository
{
    Task<List<UserTaskPreference>> GetByUserIdAsync(int userId, int top);
    Task UpsertAsync(int userId, int taskItemId, int usageCount);
}
