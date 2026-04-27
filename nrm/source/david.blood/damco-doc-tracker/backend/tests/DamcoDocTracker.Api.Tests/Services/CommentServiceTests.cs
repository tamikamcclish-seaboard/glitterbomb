using DamcoDocTracker.Api.Dtos;
using DamcoDocTracker.Api.Models;
using DamcoDocTracker.Api.Repositories;
using DamcoDocTracker.Api.Services;
using NSubstitute;

namespace DamcoDocTracker.Api.Tests.Services;

[Trait("Category", "Unit")]
public class CommentServiceTests
{
    private readonly ICommentRepository _commentRepo;
    private readonly IDocumentRepository _docRepo;
    private readonly CommentService _sut;

    public CommentServiceTests()
    {
        _commentRepo = Substitute.For<ICommentRepository>();
        _docRepo = Substitute.For<IDocumentRepository>();
        _sut = new CommentService(_commentRepo, _docRepo);
    }

    private static Document MakeDocument(int id = 1) => new()
    {
        Id = id,
        Name = "Test",
        DocumentType = "Policy",
        DateReceived = DateOnly.FromDateTime(DateTime.UtcNow),
        CurrentStatus = "Received",
        CreatedAt = DateTime.UtcNow,
        CreatedBy = "user@test.com",
        UpdatedAt = DateTime.UtcNow,
    };

    [Fact]
    public async Task CreateAsync_ReturnsCommentDto()
    {
        _docRepo.GetByIdAsync(1).Returns(MakeDocument());
        _commentRepo.CreateAsync(Arg.Any<Comment>()).Returns(ci => ci.Arg<Comment>());

        var result = await _sut.CreateAsync(1, new CreateCommentDto { Body = "Great work" }, "user@test.com", "Test User");

        Assert.Equal("Great work", result.Body);
        Assert.Equal("Test User", result.AuthorName);
        Assert.Equal("user@test.com", result.AuthorEmail);
    }

    [Fact]
    public async Task CreateAsync_TrimsBody()
    {
        _docRepo.GetByIdAsync(1).Returns(MakeDocument());
        _commentRepo.CreateAsync(Arg.Any<Comment>()).Returns(ci => ci.Arg<Comment>());

        var result = await _sut.CreateAsync(1, new CreateCommentDto { Body = "  Trimmed  " }, "u@t.com", "U");

        Assert.Equal("Trimmed", result.Body);
    }

    [Fact]
    public async Task CreateAsync_ThrowsValidation_WhenBodyEmpty()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(
            () => _sut.CreateAsync(1, new CreateCommentDto { Body = "" }, "u@t.com", "U"));
        Assert.Contains("required", ex.Message);
    }

    [Fact]
    public async Task CreateAsync_ThrowsValidation_WhenBodyWhitespaceOnly()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(
            () => _sut.CreateAsync(1, new CreateCommentDto { Body = "   " }, "u@t.com", "U"));
        Assert.Contains("required", ex.Message);
    }

    [Fact]
    public async Task CreateAsync_ThrowsValidation_WhenBodyTooLong()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(
            () => _sut.CreateAsync(1, new CreateCommentDto { Body = new string('x', 2001) }, "u@t.com", "U"));
        Assert.Contains("2000 characters", ex.Message);
    }

    [Fact]
    public async Task CreateAsync_ThrowsKeyNotFound_WhenDocumentNotFound()
    {
        _docRepo.GetByIdAsync(99).Returns((Document?)null);

        await Assert.ThrowsAsync<KeyNotFoundException>(
            () => _sut.CreateAsync(99, new CreateCommentDto { Body = "Hello" }, "u@t.com", "U"));
    }

    [Fact]
    public async Task CreateAsync_AttributesAuthorCorrectly()
    {
        _docRepo.GetByIdAsync(1).Returns(MakeDocument());
        Comment? captured = null;
        _commentRepo.CreateAsync(Arg.Do<Comment>(c => captured = c))
            .Returns(ci => ci.Arg<Comment>());

        await _sut.CreateAsync(1, new CreateCommentDto { Body = "Test" }, "jane@example.com", "Jane Doe");

        Assert.NotNull(captured);
        Assert.Equal("Jane Doe", captured!.AuthorName);
        Assert.Equal("jane@example.com", captured.AuthorEmail);
        Assert.Equal(1, captured.DocumentId);
    }
}
