using Award.Api.Data;
using Award.Api.DTOs.Employees;
using Award.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Award.Api.Services;

public interface ICardService
{
    Task<PagedResult<CardQueueDto>> GetQueueAsync(string? status, int page, int pageSize);
    Task<byte[]?> GetCardPdfAsync(int id);
    Task<bool> UpdateStatusAsync(int id, string status);
    Task<int> BatchGenerateAsync();
}

public record CardQueueDto(
    int Id,
    int RecognitionEventId,
    int EmployeeId,
    string EmployeeName,
    string EventType,
    DateTime EventDate,
    string CardStatus,
    DateTime QueuedAt,
    DateTime? GeneratedAt,
    DateTime? PrintedAt,
    DateTime? DistributedAt
);

public class CardService : ICardService
{
    private readonly AwardDbContext _db;
    private readonly ILogger<CardService> _logger;

    public CardService(AwardDbContext db, ILogger<CardService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<PagedResult<CardQueueDto>> GetQueueAsync(string? status, int page, int pageSize)
    {
        var query = _db.PhysicalCardQueue
            .Include(c => c.Employee)
            .Include(c => c.RecognitionEvent)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<CardStatus>(status, out var cardStatus))
            query = query.Where(c => c.CardStatus == cardStatus);

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(c => c.QueuedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(c => new CardQueueDto(
                c.Id, c.RecognitionEventId, c.EmployeeId,
                c.Employee.FirstName + " " + c.Employee.LastName,
                c.RecognitionEvent.EventType.ToString(),
                c.RecognitionEvent.EventDate,
                c.CardStatus.ToString(),
                c.QueuedAt, c.GeneratedAt, c.PrintedAt, c.DistributedAt
            ))
            .ToListAsync();

        return new PagedResult<CardQueueDto>(items, totalCount, page, pageSize);
    }

    public async Task<byte[]?> GetCardPdfAsync(int id)
    {
        var card = await _db.PhysicalCardQueue
            .Include(c => c.Employee)
            .Include(c => c.RecognitionEvent)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (card == null) return null;

        // TODO M6: Replace with QuestPDF generation
        var pdfContent = $"Recognition Card for {card.Employee.FullName}\n" +
                         $"Event: {card.RecognitionEvent.EventType}\n" +
                         $"Date: {card.RecognitionEvent.EventDate:MMMM d, yyyy}";
        return System.Text.Encoding.UTF8.GetBytes(pdfContent);
    }

    public async Task<bool> UpdateStatusAsync(int id, string status)
    {
        if (!Enum.TryParse<CardStatus>(status, out var cardStatus))
            return false;

        var card = await _db.PhysicalCardQueue.FindAsync(id);
        if (card == null) return false;

        card.CardStatus = cardStatus;
        switch (cardStatus)
        {
            case CardStatus.Generated: card.GeneratedAt = DateTime.UtcNow; break;
            case CardStatus.Printed: card.PrintedAt = DateTime.UtcNow; break;
            case CardStatus.Distributed: card.DistributedAt = DateTime.UtcNow; break;
        }

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<int> BatchGenerateAsync()
    {
        var queued = await _db.PhysicalCardQueue
            .Where(c => c.CardStatus == CardStatus.Queued)
            .ToListAsync();

        foreach (var card in queued)
        {
            card.CardStatus = CardStatus.Generated;
            card.GeneratedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
        _logger.LogInformation("Batch generated {Count} cards", queued.Count);
        return queued.Count;
    }
}
