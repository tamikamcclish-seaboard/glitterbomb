using Award.Api.DTOs.Employees;
using Award.Api.DTOs.Rewards;
using Award.Api.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Award.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RewardsController : ControllerBase
{
    private readonly IRewardService _rewardService;

    public RewardsController(IRewardService rewardService)
    {
        _rewardService = rewardService;
    }

    [HttpGet("claim/{token}")]
    [AllowAnonymous]
    public async Task<ActionResult<RewardClaimDto>> GetClaim(string token)
    {
        var reward = await _rewardService.GetRewardByTokenAsync(token);
        if (reward is null) return NotFound();
        return Ok(reward);
    }

    [HttpPost("claim/{token}")]
    [AllowAnonymous]
    public async Task<ActionResult<RewardClaimDto>> SubmitClaim(string token, [FromBody] RewardSelectionDto selection)
    {
        var result = await _rewardService.SubmitSelectionAsync(token, selection);
        if (result is null) return BadRequest(new { error = "Invalid token, expired, or already claimed" });
        return Ok(result);
    }

    [HttpGet]
    [Authorize(Policy = "HRAdmin")]
    public async Task<ActionResult<PagedResult<RewardListDto>>> GetRewards([FromQuery] RewardFilterDto filter)
    {
        var result = await _rewardService.GetRewardsAsync(filter);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    [Authorize(Policy = "HRAdmin")]
    public async Task<ActionResult<RewardListDto>> GetReward(int id)
    {
        var reward = await _rewardService.GetRewardByIdAsync(id);
        if (reward is null) return NotFound();
        return Ok(reward);
    }

    [HttpGet("schedule")]
    [Authorize(Policy = "HRAdmin")]
    public async Task<ActionResult<IReadOnlyList<RewardScheduleDto>>> GetSchedule()
    {
        var schedule = await _rewardService.GetScheduleAsync();
        return Ok(schedule);
    }

    [HttpPut("schedule")]
    [Authorize(Policy = "HRAdmin")]
    public async Task<IActionResult> UpdateSchedule([FromBody] IReadOnlyList<RewardScheduleUpdateDto> schedules)
    {
        await _rewardService.UpdateScheduleAsync(schedules);
        return NoContent();
    }
}
