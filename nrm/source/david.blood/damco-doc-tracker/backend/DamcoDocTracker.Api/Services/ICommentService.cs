using DamcoDocTracker.Api.Dtos;

namespace DamcoDocTracker.Api.Services;

public interface ICommentService
{
    Task<CommentDto> CreateAsync(int documentId, CreateCommentDto dto, string userEmail, string userName);
}
