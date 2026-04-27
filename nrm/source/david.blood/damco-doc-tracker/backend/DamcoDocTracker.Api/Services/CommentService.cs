using DamcoDocTracker.Api.Dtos;
using DamcoDocTracker.Api.Models;
using DamcoDocTracker.Api.Repositories;

namespace DamcoDocTracker.Api.Services;

public class CommentService : ICommentService
{
    private readonly ICommentRepository _commentRepo;
    private readonly IDocumentRepository _documentRepo;

    public CommentService(ICommentRepository commentRepo, IDocumentRepository documentRepo)
    {
        _commentRepo = commentRepo;
        _documentRepo = documentRepo;
    }

    public async Task<CommentDto> CreateAsync(int documentId, CreateCommentDto dto, string userEmail, string userName)
    {
        var body = dto.Body.Trim();
        if (string.IsNullOrWhiteSpace(body))
            throw new ValidationException("Comment body is required.");
        if (body.Length > 2000)
            throw new ValidationException("Comment body must be 2000 characters or fewer.");

        var doc = await _documentRepo.GetByIdAsync(documentId);
        if (doc is null)
            throw new KeyNotFoundException($"Document {documentId} not found.");

        var comment = new Comment
        {
            DocumentId = documentId,
            Body = body,
            AuthorName = userName,
            AuthorEmail = userEmail,
            CreatedAt = DateTime.UtcNow,
        };

        await _commentRepo.CreateAsync(comment);

        return new CommentDto(comment.Id, comment.Body, comment.AuthorName, comment.AuthorEmail, comment.CreatedAt);
    }
}
