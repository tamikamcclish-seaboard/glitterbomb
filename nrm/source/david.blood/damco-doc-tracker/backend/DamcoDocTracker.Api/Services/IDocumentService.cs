using DamcoDocTracker.Api.Dtos;

namespace DamcoDocTracker.Api.Services;

public interface IDocumentService
{
    Task<List<DocumentListDto>> GetAllAsync(string? status, string? type, string? sort, string? order);
    Task<DocumentDto?> GetByIdAsync(int id);
    Task<DocumentDto> CreateAsync(CreateDocumentDto dto, string userEmail, string userName);
    Task<DocumentDto?> UpdateStatusAsync(int id, UpdateStatusDto dto, string userEmail, string userName);
}
