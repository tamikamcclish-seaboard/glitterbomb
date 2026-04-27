using StarLog.Api.Models;

namespace StarLog.Api.Repositories;

public interface ISettingsRepository
{
    Task<SystemSetting?> GetSettingAsync(string key);
    Task<List<SystemSetting>> GetAllSettingsAsync();
    Task UpsertSettingAsync(string key, string value);
}
