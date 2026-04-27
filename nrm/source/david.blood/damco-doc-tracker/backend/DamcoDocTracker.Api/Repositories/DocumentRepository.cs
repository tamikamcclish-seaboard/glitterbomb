using DamcoDocTracker.Api.Data;
using DamcoDocTracker.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace DamcoDocTracker.Api.Repositories;

public class DocumentRepository : IDocumentRepository
{
    private readonly AppDbContext _db;

    public DocumentRepository(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<Document>> GetAllAsync(string? status, string? type, string sortField, string sortOrder)
    {
        var query = _db.Documents.AsQueryable();

        if (!string.IsNullOrEmpty(status))
            query = query.Where(d => d.CurrentStatus == status);

        if (!string.IsNullOrEmpty(type))
            query = query.Where(d => d.DocumentType == type);

        query = sortField?.ToLowerInvariant() switch
        {
            "status" => sortOrder == "asc"
                ? query.OrderBy(d => d.CurrentStatus)
                : query.OrderByDescending(d => d.CurrentStatus),
            _ => sortOrder == "asc"
                ? query.OrderBy(d => d.UpdatedAt)
                : query.OrderByDescending(d => d.UpdatedAt),
        };

        return await query.ToListAsync();
    }

    public async Task<Document?> GetByIdAsync(int id)
    {
        return await _db.Documents
            .Include(d => d.StatusHistories.OrderByDescending(s => s.ChangedAt))
            .Include(d => d.Comments.OrderByDescending(c => c.CreatedAt))
            .FirstOrDefaultAsync(d => d.Id == id);
    }

    public async Task<Document> CreateAsync(Document document)
    {
        _db.Documents.Add(document);
        await _db.SaveChangesAsync();
        return document;
    }

    public async Task UpdateAsync(Document document)
    {
        await _db.SaveChangesAsync();
    }
}
