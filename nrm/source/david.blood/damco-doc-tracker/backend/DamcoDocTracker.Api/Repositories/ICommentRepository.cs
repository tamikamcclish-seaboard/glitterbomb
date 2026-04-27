using DamcoDocTracker.Api.Models;

namespace DamcoDocTracker.Api.Repositories;

public interface ICommentRepository
{
    Task<Comment> CreateAsync(Comment comment);
}
