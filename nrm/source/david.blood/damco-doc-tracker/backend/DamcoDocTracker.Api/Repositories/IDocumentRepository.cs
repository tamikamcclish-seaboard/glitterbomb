using DamcoDocTracker.Api.Models;

namespace DamcoDocTracker.Api.Repositories;

public interface IDocumentRepository
{
    Task<List<Document>> GetAllAsync(string? status, string? type, string sortField, string sortOrder);
    Task<Document?> GetByIdAsync(int id);
    Task<Document> CreateAsync(Document document);
    Task UpdateAsync(Document document);
}
