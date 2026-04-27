using DamcoDocTracker.Api.Dtos;
using DamcoDocTracker.Api.Models;
using DamcoDocTracker.Api.Repositories;

namespace DamcoDocTracker.Api.Services;

public class DocumentService : IDocumentService
{
    private static readonly string[] ValidDocumentTypes =
        ["Policy", "Requirement", "Prototype", "Test Plan", "Test Case"];

    private static readonly string[] StatusSequence =
        ["Received", "Under Review", "Feedback Sent", "Response Received", "Closed"];

    private readonly IDocumentRepository _documentRepo;

    public DocumentService(IDocumentRepository documentRepo)
    {
        _documentRepo = documentRepo;
    }

    public async Task<List<DocumentListDto>> GetAllAsync(string? status, string? type, string? sort, string? order)
    {
        var docs = await _documentRepo.GetAllAsync(status, type, sort ?? "date", order ?? "desc");
        return docs.Select(d => new DocumentListDto(
            d.Id, d.Name, d.DocumentType, d.CurrentStatus, d.UpdatedAt
        )).ToList();
    }

    public async Task<DocumentDto?> GetByIdAsync(int id)
    {
        var doc = await _documentRepo.GetByIdAsync(id);
        if (doc is null) return null;
        return MapToDto(doc);
    }

    public async Task<DocumentDto> CreateAsync(CreateDocumentDto dto, string userEmail, string userName)
    {
        var name = dto.Name.Trim();
        var notes = dto.Notes?.Trim();

        if (string.IsNullOrWhiteSpace(name))
            throw new ValidationException("Name is required.");
        if (name.Length > 255)
            throw new ValidationException("Name must be 255 characters or fewer.");
        if (!ValidDocumentTypes.Contains(dto.DocumentType))
            throw new ValidationException($"Document type must be one of: {string.Join(", ", ValidDocumentTypes)}.");
        if (dto.DateReceived > DateOnly.FromDateTime(DateTime.UtcNow))
            throw new ValidationException("Date received cannot be in the future.");
        if (notes is { Length: > 2000 })
            throw new ValidationException("Notes must be 2000 characters or fewer.");

        var now = DateTime.UtcNow;
        var document = new Document
        {
            Name = name,
            DocumentType = dto.DocumentType,
            DateReceived = dto.DateReceived,
            Notes = notes,
            CurrentStatus = "Received",
            CreatedAt = now,
            CreatedBy = userEmail,
            UpdatedAt = now,
        };

        document.StatusHistories.Add(new StatusHistory
        {
            Status = "Received",
            ChangedBy = userName,
            ChangedAt = now,
        });

        await _documentRepo.CreateAsync(document);

        return (await GetByIdAsync(document.Id))!;
    }

    public async Task<DocumentDto?> UpdateStatusAsync(int id, UpdateStatusDto dto, string userEmail, string userName)
    {
        var doc = await _documentRepo.GetByIdAsync(id);
        if (doc is null) return null;

        var currentIndex = Array.IndexOf(StatusSequence, doc.CurrentStatus);
        if (currentIndex < 0 || currentIndex >= StatusSequence.Length - 1)
            throw new InvalidStatusTransitionException($"Cannot advance status from '{doc.CurrentStatus}'.");

        var nextStatus = StatusSequence[currentIndex + 1];
        var now = DateTime.UtcNow;

        doc.CurrentStatus = nextStatus;
        doc.UpdatedAt = now;
        doc.StatusHistories.Add(new StatusHistory
        {
            Status = nextStatus,
            ChangedBy = userName,
            ChangedAt = now,
            Comment = dto.Comment?.Trim(),
        });

        await _documentRepo.UpdateAsync(doc);

        return (await GetByIdAsync(id))!;
    }

    private static DocumentDto MapToDto(Document doc)
    {
        return new DocumentDto(
            doc.Id,
            doc.Name,
            doc.DocumentType,
            doc.DateReceived,
            doc.Notes,
            doc.CurrentStatus,
            doc.CreatedAt,
            doc.CreatedBy,
            doc.UpdatedAt,
            doc.StatusHistories.Select(s => new StatusHistoryDto(
                s.Id, s.Status, s.ChangedBy, s.ChangedAt, s.Comment
            )).ToList(),
            doc.Comments.Select(c => new CommentDto(
                c.Id, c.Body, c.AuthorName, c.AuthorEmail, c.CreatedAt
            )).ToList()
        );
    }
}

public class ValidationException : Exception
{
    public ValidationException(string message) : base(message) { }
}

public class InvalidStatusTransitionException : Exception
{
    public InvalidStatusTransitionException(string message) : base(message) { }
}
