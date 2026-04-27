using Microsoft.EntityFrameworkCore;
using WorkCockpit.Api.Data;
using WorkCockpit.Api.DTOs;
using WorkCockpit.Api.Models;

namespace WorkCockpit.Api.Services;

public class SettingsService
{
    private readonly WorkCockpitDbContext _db;

    public SettingsService(WorkCockpitDbContext db) => _db = db;

    public async Task<SettingsDto> GetAsync()
    {
        var s = await _db.Settings.AsNoTracking().FirstAsync();
        return new SettingsDto(s.HoldThresholdDays, s.DefaultExpectedCadenceDays);
    }

    public async Task<SettingsDto> UpdateAsync(SettingsDto dto)
    {
        var s = await _db.Settings.FirstAsync();
        s.HoldThresholdDays = dto.HoldThresholdDays;
        s.DefaultExpectedCadenceDays = dto.DefaultExpectedCadenceDays;
        await _db.SaveChangesAsync();
        return new SettingsDto(s.HoldThresholdDays, s.DefaultExpectedCadenceDays);
    }
}
