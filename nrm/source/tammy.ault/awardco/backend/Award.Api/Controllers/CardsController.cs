using Award.Api.DTOs.Employees;
using Award.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Award.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "HRAdmin")]
public class CardsController : ControllerBase
{
    private readonly ICardService _cardService;

    public CardsController(ICardService cardService)
    {
        _cardService = cardService;
    }

    [HttpGet("queue")]
    public async Task<ActionResult<PagedResult<CardQueueDto>>> GetQueue(
        [FromQuery] string? status, [FromQuery] int page = 1, [FromQuery] int pageSize = 25)
    {
        var result = await _cardService.GetQueueAsync(status, page, pageSize);
        return Ok(result);
    }

    [HttpGet("{id:int}/pdf")]
    public async Task<IActionResult> GetPdf(int id)
    {
        var pdf = await _cardService.GetCardPdfAsync(id);
        if (pdf is null) return NotFound();
        return File(pdf, "application/pdf", $"card-{id}.pdf");
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] CardStatusUpdateDto dto)
    {
        var success = await _cardService.UpdateStatusAsync(id, dto.Status);
        if (!success) return BadRequest(new { error = "Invalid card or status" });
        return NoContent();
    }

    [HttpPost("batch-print")]
    public async Task<ActionResult<object>> BatchPrint()
    {
        var count = await _cardService.BatchGenerateAsync();
        return Ok(new { generatedCount = count });
    }
}

public record CardStatusUpdateDto
{
    public string Status { get; init; } = string.Empty;
}
