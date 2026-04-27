using StarLog.Api.DTOs.Settings;

namespace StarLog.Api.Services;

public interface ISettingsService
{
    Task<SystemSettingsDto> GetSystemSettingsAsync();
    Task<SystemSettingsDto> UpdateSystemSettingsAsync(UpdateSystemSettingsDto dto);
    Task<EmailSettingsDto> GetEmailSettingsAsync();
    Task<EmailSettingsDto> UpdateEmailSettingsAsync(UpdateEmailSettingsDto dto);
}
