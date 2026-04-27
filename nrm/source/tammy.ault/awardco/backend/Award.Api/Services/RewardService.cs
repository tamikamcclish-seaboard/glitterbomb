using Award.Api.Data;
using Award.Api.DTOs.Employees;
using Award.Api.DTOs.Rewards;
using Award.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Award.Api.Services;

public class RewardService : IRewardService
{
    private readonly AwardDbContext _db;
    private readonly IEmailService _emailService;
    private readonly ILogger<RewardService> _logger;

    public RewardService(AwardDbContext db, IEmailService emailService, ILogger<RewardService> logger)
    {
        _db = db;
        _emailService = emailService;
        _logger = logger;
    }

    public async Task<RewardClaimDto?> GetRewardByTokenAsync(string token)
    {
        var reward = await _db.RewardTransactions
            .Include(r => r.RecognitionEvent)
            .FirstOrDefaultAsync(r => r.RedemptionToken == token);

        if (reward == null) return null;

        return new RewardClaimDto(
            reward.Id, reward.EmployeeName,
            reward.RecognitionEvent.EventType.ToString(),
            reward.RecognitionEvent.EventDate,
            reward.RecognitionEvent.YearsOfService,
            reward.MonetaryAmount, reward.Status.ToString(),
            reward.TokenExpiresAt);
    }

    public async Task<RewardClaimDto?> SubmitSelectionAsync(string token, RewardSelectionDto selection)
    {
        var reward = await _db.RewardTransactions
            .Include(r => r.RecognitionEvent)
            .Include(r => r.Employee)
            .FirstOrDefaultAsync(r => r.RedemptionToken == token);

        if (reward == null) return null;
        if (reward.TokenExpiresAt < DateTime.UtcNow) return null;
        if (reward.Status != RewardStatus.Pending) return null;

        if (!Enum.TryParse<GiftType>(selection.GiftType, out var giftType))
            return null;

        reward.GiftType = giftType;
        reward.GiftDetails = selection.GiftDetails;
        reward.Status = RewardStatus.Selected;
        reward.SelectedAt = DateTime.UtcNow;
        reward.DateGiftReceived = DateTime.UtcNow;

        // Deduct from budget
        var budget = await _db.BudgetAllocations
            .FirstOrDefaultAsync(b => b.CostCenter == reward.CostCenter && b.IsActive);
        if (budget != null)
        {
            budget.SpentToDate += reward.MonetaryAmount;
            budget.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();

        await _emailService.SendRewardConfirmationEmailAsync(reward.Employee, reward);

        _logger.LogInformation("Reward {Id} selected: {GiftType} for ${Amount}", reward.Id, giftType, reward.MonetaryAmount);

        return new RewardClaimDto(
            reward.Id, reward.EmployeeName,
            reward.RecognitionEvent.EventType.ToString(),
            reward.RecognitionEvent.EventDate,
            reward.RecognitionEvent.YearsOfService,
            reward.MonetaryAmount, reward.Status.ToString(),
            reward.TokenExpiresAt);
    }

    public async Task<PagedResult<RewardListDto>> GetRewardsAsync(RewardFilterDto filter)
    {
        var query = _db.RewardTransactions.AsQueryable();

        if (!string.IsNullOrWhiteSpace(filter.Status) && Enum.TryParse<RewardStatus>(filter.Status, out var status))
            query = query.Where(r => r.Status == status);

        if (filter.DateFrom.HasValue)
            query = query.Where(r => r.CreatedAt >= filter.DateFrom.Value);

        if (filter.DateTo.HasValue)
            query = query.Where(r => r.CreatedAt <= filter.DateTo.Value);

        if (!string.IsNullOrWhiteSpace(filter.CostCenter))
            query = query.Where(r => r.CostCenter == filter.CostCenter);

        if (filter.EmployeeId.HasValue)
            query = query.Where(r => r.EmployeeId == filter.EmployeeId.Value);

        var totalCount = await query.CountAsync();
        var page = Math.Max(1, filter.Page);
        var pageSize = Math.Clamp(filter.PageSize, 1, 100);

        var items = await query
            .OrderByDescending(r => r.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new RewardListDto(
                r.Id, r.EmployeeId, r.EmployeeName, r.AdpEmployeeId,
                r.FileNumber, r.MonetaryAmount, r.GiftType.HasValue ? r.GiftType.Value.ToString() : null,
                r.GiftDetails, r.CostCenter, r.PayGroup, r.Status.ToString(),
                r.DateGiftReceived, r.SelectedAt, r.CreatedAt
            ))
            .ToListAsync();

        return new PagedResult<RewardListDto>(items, totalCount, page, pageSize);
    }

    public async Task<RewardListDto?> GetRewardByIdAsync(int id)
    {
        return await _db.RewardTransactions
            .Where(r => r.Id == id)
            .Select(r => new RewardListDto(
                r.Id, r.EmployeeId, r.EmployeeName, r.AdpEmployeeId,
                r.FileNumber, r.MonetaryAmount, r.GiftType.HasValue ? r.GiftType.Value.ToString() : null,
                r.GiftDetails, r.CostCenter, r.PayGroup, r.Status.ToString(),
                r.DateGiftReceived, r.SelectedAt, r.CreatedAt
            ))
            .FirstOrDefaultAsync();
    }

    public async Task<IReadOnlyList<RewardScheduleDto>> GetScheduleAsync()
    {
        return await _db.RewardSchedules
            .OrderBy(s => s.MilestoneYear)
            .Select(s => new RewardScheduleDto(s.Id, s.MilestoneYear, s.RewardAmount, s.IsActive))
            .ToListAsync();
    }

    public async Task UpdateScheduleAsync(IReadOnlyList<RewardScheduleUpdateDto> schedules)
    {
        foreach (var update in schedules)
        {
            var existing = await _db.RewardSchedules.FirstOrDefaultAsync(s => s.MilestoneYear == update.MilestoneYear);
            if (existing != null)
            {
                existing.RewardAmount = update.RewardAmount;
                existing.IsActive = update.IsActive;
                existing.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                _db.RewardSchedules.Add(new RewardSchedule
                {
                    MilestoneYear = update.MilestoneYear,
                    RewardAmount = update.RewardAmount,
                    IsActive = update.IsActive
                });
            }
        }
        await _db.SaveChangesAsync();
    }
}
