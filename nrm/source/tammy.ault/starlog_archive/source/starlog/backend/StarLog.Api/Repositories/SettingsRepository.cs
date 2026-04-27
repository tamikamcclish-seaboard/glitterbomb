using Microsoft.EntityFrameworkCore;
using StarLog.Api.Data;
using StarLog.Api.Models;

namespace StarLog.Api.Repositories;

public class SettingsRepository : ISettingsRepository
{
    private readonly StarLogDbContext _context;

    public SettingsRepository(StarLogDbContext context)
    {
        _context = context;
    }

    public async Task<SystemSetting?> GetSettingAsync(string key)
    {
        return await _context.SystemSettings
            .FirstOrDefaultAsync(s => s.Key == key);
    }

    public async Task<List<SystemSetting>> GetAllSettingsAsync()
    {
        return await _context.SystemSettings
            .OrderBy(s => s.Key)
            .ToListAsync();
    }

    public async Task UpsertSettingAsync(string key, string value)
    {
        var setting = await _context.SystemSettings
            .FirstOrDefaultAsync(s => s.Key == key);

        if (setting is null)
        {
            _context.SystemSettings.Add(new SystemSetting
            {
                Key = key,
                Value = value
            });
        }
        else
        {
            setting.Value = value;
        }

        await _context.SaveChangesAsync();
    }
}
