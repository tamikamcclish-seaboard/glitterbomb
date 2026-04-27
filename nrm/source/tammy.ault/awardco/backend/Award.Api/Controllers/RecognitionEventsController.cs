using Award.Api.Data;
using Award.Api.DTOs.Employees;
using Award.Api.DTOs.Recognition;
using Award.Api.Models;
using Award.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Award.Api.Controllers;

[ApiController]
[Route("api/recognition-events")]
[Authorize(Policy = "HRAdmin")]
public class RecognitionEventsController : ControllerBase
{
    private readonly AwardDbContext _db;
    private readonly IRecognitionService _recognitionService;

    public RecognitionEventsController(AwardDbContext db, IRecognitionService recognitionService)
    {
        _db = db;
        _recognitionService = recognitionService;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<RecognitionEventListDto>>> GetEvents(
        [FromQuery] RecognitionEventFilterDto filter)
    {
        var query = _db.RecognitionEvents
            .Include(e => e.Employee)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(filter.EventType) && Enum.TryParse<EventType>(filter.EventType, out var eventType))
            query = query.Where(e => e.EventType == eventType);

        if (filter.DateFrom.HasValue)
            query = query.Where(e => e.EventDate >= filter.DateFrom.Value);

        if (filter.DateTo.HasValue)
            query = query.Where(e => e.EventDate <= filter.DateTo.Value);

        if (!string.IsNullOrWhiteSpace(filter.DeliveryStatus) && Enum.TryParse<DeliveryStatus>(filter.DeliveryStatus, out var status))
            query = query.Where(e => e.DeliveryStatus == status);

        if (!string.IsNullOrWhiteSpace(filter.CostCenter))
            query = query.Where(e => e.Employee.CostCenter == filter.CostCenter);

        var totalCount = await query.CountAsync();
        var page = Math.Max(1, filter.Page);
        var pageSize = Math.Clamp(filter.PageSize, 1, 100);

        var items = await query
            .OrderByDescending(e => e.EventDate)
            .ThenBy(e => e.Employee.LastName)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(e => new RecognitionEventListDto(
                e.Id, e.EmployeeId,
                e.Employee.FirstName + " " + e.Employee.LastName,
                e.EventType.ToString(), e.EventDate, e.YearsOfService,
                e.DeliveryMethod.ToString(), e.DeliveryStatus.ToString(),
                e.ManagerNotified, e.HasMonetaryReward, e.RewardAmount,
                e.CreatedAt, e.ProcessedAt
            ))
            .ToListAsync();

        return Ok(new PagedResult<RecognitionEventListDto>(items, totalCount, page, pageSize));
    }

    [HttpGet("upcoming")]
    [Authorize(Policy = "Manager")]
    public async Task<ActionResult<IReadOnlyList<RecognitionEventListDto>>> GetUpcoming()
    {
        var thirtyDaysOut = DateTime.UtcNow.AddDays(30);

        var items = await _db.RecognitionEvents
            .Include(e => e.Employee)
            .Where(e => e.EventDate >= DateTime.UtcNow && e.EventDate <= thirtyDaysOut)
            .OrderBy(e => e.EventDate)
            .Select(e => new RecognitionEventListDto(
                e.Id, e.EmployeeId,
                e.Employee.FirstName + " " + e.Employee.LastName,
                e.EventType.ToString(), e.EventDate, e.YearsOfService,
                e.DeliveryMethod.ToString(), e.DeliveryStatus.ToString(),
                e.ManagerNotified, e.HasMonetaryReward, e.RewardAmount,
                e.CreatedAt, e.ProcessedAt
            ))
            .ToListAsync();

        return Ok(items);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RecognitionEventDetailDto>> GetEvent(int id)
    {
        var evt = await _db.RecognitionEvents
            .Include(e => e.Employee)
            .Include(e => e.RewardTransaction)
            .Include(e => e.PhysicalCard)
            .Where(e => e.Id == id)
            .Select(e => new RecognitionEventDetailDto(
                e.Id, e.EmployeeId,
                e.Employee.FirstName + " " + e.Employee.LastName,
                e.Employee.CostCenter,
                e.EventType.ToString(), e.EventDate, e.YearsOfService,
                e.DeliveryMethod.ToString(), e.DeliveryStatus.ToString(),
                e.ManagerNotified, e.ManagerNotifiedAt,
                e.HasMonetaryReward, e.RewardAmount,
                e.CreatedAt, e.ProcessedAt,
                e.RewardTransaction != null ? e.RewardTransaction.Id : (int?)null,
                e.PhysicalCard != null ? e.PhysicalCard.Id : (int?)null
            ))
            .FirstOrDefaultAsync();

        if (evt is null)
            return NotFound();

        return Ok(evt);
    }

    [HttpPost("manual")]
    public async Task<ActionResult<RecognitionRunResult>> ManualTrigger([FromBody] ManualTriggerDto request)
    {
        var result = await _recognitionService.RunManualRecognitionAsync(request.Date);
        return Ok(result);
    }
}
