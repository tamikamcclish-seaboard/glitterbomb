using Award.Api.DTOs.Employees;
using Award.Api.DTOs.Rewards;

namespace Award.Api.Services;

public interface IRewardService
{
    Task<RewardClaimDto?> GetRewardByTokenAsync(string token);
    Task<RewardClaimDto?> SubmitSelectionAsync(string token, RewardSelectionDto selection);
    Task<PagedResult<RewardListDto>> GetRewardsAsync(RewardFilterDto filter);
    Task<RewardListDto?> GetRewardByIdAsync(int id);
    Task<IReadOnlyList<RewardScheduleDto>> GetScheduleAsync();
    Task UpdateScheduleAsync(IReadOnlyList<RewardScheduleUpdateDto> schedules);
}

public record RewardFilterDto
{
    public string? Status { get; init; }
    public DateTime? DateFrom { get; init; }
    public DateTime? DateTo { get; init; }
    public string? CostCenter { get; init; }
    public int? EmployeeId { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 25;
}
