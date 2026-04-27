using Award.Api.Data;
using Award.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Award.Api.Services;

public interface IConfigService
{
    Task<IReadOnlyList<RecognitionRuleDto>> GetRecognitionRulesAsync();
    Task<RecognitionRuleDto?> UpdateRecognitionRuleAsync(string eventType, RecognitionRuleUpdateDto dto);
    Task<IReadOnlyList<SystemSettingDto>> GetSettingsAsync();
    Task UpdateSettingsAsync(IReadOnlyList<SystemSettingUpdateDto> settings);
}

public record RecognitionRuleDto(
    int Id,
    string EventType,
    bool IsEnabled,
    string EmailTemplateSubject,
    string EmailTemplateBody,
    string CardTemplateMessage,
    int ManagerNotifyDaysBefore
);

public record RecognitionRuleUpdateDto
{
    public bool IsEnabled { get; init; }

    [System.ComponentModel.DataAnnotations.MaxLength(200)]
    public string? EmailTemplateSubject { get; init; }

    [System.ComponentModel.DataAnnotations.MaxLength(4000)]
    public string? EmailTemplateBody { get; init; }

    [System.ComponentModel.DataAnnotations.MaxLength(1000)]
    public string? CardTemplateMessage { get; init; }

    [System.ComponentModel.DataAnnotations.Range(0, 90)]
    public int? ManagerNotifyDaysBefore { get; init; }
}

public record SystemSettingDto(int Id, string Key, string Value, string Description);

public record SystemSettingUpdateDto
{
    [System.ComponentModel.DataAnnotations.Required]
    [System.ComponentModel.DataAnnotations.MaxLength(100)]
    public string Key { get; init; } = string.Empty;

    [System.ComponentModel.DataAnnotations.Required]
    [System.ComponentModel.DataAnnotations.MaxLength(1000)]
    public string Value { get; init; } = string.Empty;
}

public class ConfigService : IConfigService
{
    private readonly AwardDbContext _db;

    public ConfigService(AwardDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<RecognitionRuleDto>> GetRecognitionRulesAsync()
    {
        return await _db.RecognitionRules
            .OrderBy(r => r.EventType)
            .Select(r => new RecognitionRuleDto(
                r.Id, r.EventType.ToString(), r.IsEnabled,
                r.EmailTemplateSubject, r.EmailTemplateBody,
                r.CardTemplateMessage, r.ManagerNotifyDaysBefore
            ))
            .ToListAsync();
    }

    public async Task<RecognitionRuleDto?> UpdateRecognitionRuleAsync(string eventType, RecognitionRuleUpdateDto dto)
    {
        if (!Enum.TryParse<EventType>(eventType, out var type))
            return null;

        var rule = await _db.RecognitionRules.FirstOrDefaultAsync(r => r.EventType == type);
        if (rule == null) return null;

        rule.IsEnabled = dto.IsEnabled;
        if (dto.EmailTemplateSubject != null) rule.EmailTemplateSubject = dto.EmailTemplateSubject;
        if (dto.EmailTemplateBody != null) rule.EmailTemplateBody = dto.EmailTemplateBody;
        if (dto.CardTemplateMessage != null) rule.CardTemplateMessage = dto.CardTemplateMessage;
        if (dto.ManagerNotifyDaysBefore.HasValue) rule.ManagerNotifyDaysBefore = dto.ManagerNotifyDaysBefore.Value;
        rule.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return new RecognitionRuleDto(
            rule.Id, rule.EventType.ToString(), rule.IsEnabled,
            rule.EmailTemplateSubject, rule.EmailTemplateBody,
            rule.CardTemplateMessage, rule.ManagerNotifyDaysBefore);
    }

    public async Task<IReadOnlyList<SystemSettingDto>> GetSettingsAsync()
    {
        return await _db.SystemSettings
            .OrderBy(s => s.Key)
            .Select(s => new SystemSettingDto(s.Id, s.Key, s.Value, s.Description))
            .ToListAsync();
    }

    public async Task UpdateSettingsAsync(IReadOnlyList<SystemSettingUpdateDto> settings)
    {
        foreach (var update in settings)
        {
            var existing = await _db.SystemSettings.FirstOrDefaultAsync(s => s.Key == update.Key);
            if (existing != null)
            {
                existing.Value = update.Value;
                existing.UpdatedAt = DateTime.UtcNow;
            }
        }
        await _db.SaveChangesAsync();
    }
}
