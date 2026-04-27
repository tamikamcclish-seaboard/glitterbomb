using DamcoDocTracker.Api.Dtos;
using DamcoDocTracker.Api.Models;
using DamcoDocTracker.Api.Repositories;
using DamcoDocTracker.Api.Services;
using NSubstitute;

namespace DamcoDocTracker.Api.Tests.Services;

[Trait("Category", "Unit")]
public class DocumentServiceTests
{
    private readonly IDocumentRepository _repo;
    private readonly DocumentService _sut;

    public DocumentServiceTests()
    {
        _repo = Substitute.For<IDocumentRepository>();
        _sut = new DocumentService(_repo);
    }

    private static CreateDocumentDto ValidDto(
        string? name = null,
        string? docType = null,
        DateOnly? dateReceived = null,
        string? notes = null) => new()
    {
        Name = name ?? "Test Doc",
        DocumentType = docType ?? "Policy",
        DateReceived = dateReceived ?? DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)),
        Notes = notes
    };

    private static Document MakeDocument(int id = 1, string status = "Received")
    {
        var doc = new Document
        {
            Id = id,
            Name = "Test Doc",
            DocumentType = "Policy",
            DateReceived = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)),
            CurrentStatus = status,
            CreatedAt = DateTime.UtcNow,
            CreatedBy = "user@test.com",
            UpdatedAt = DateTime.UtcNow,
        };
        doc.StatusHistories.Add(new StatusHistory
        {
            Id = 1,
            Status = "Received",
            ChangedBy = "Test User",
            ChangedAt = DateTime.UtcNow,
        });
        return doc;
    }

    private void SetupCreate()
    {
        _repo.CreateAsync(Arg.Any<Document>()).Returns(ci =>
        {
            ci.Arg<Document>().Id = 1;
            return ci.Arg<Document>();
        });
        _repo.GetByIdAsync(1).Returns(MakeDocument());
    }

    // ── Create ──────────────────────────────────────────────

    [Fact]
    public async Task CreateAsync_SetsStatusToReceived()
    {
        SetupCreate();

        var result = await _sut.CreateAsync(ValidDto(), "user@test.com", "Test User");

        Assert.Equal("Received", result.CurrentStatus);
    }

    [Fact]
    public async Task CreateAsync_AddsInitialStatusHistory()
    {
        Document? captured = null;
        _repo.CreateAsync(Arg.Do<Document>(d => { captured = d; d.Id = 1; }))
            .Returns(ci => ci.Arg<Document>());
        _repo.GetByIdAsync(1).Returns(MakeDocument());

        await _sut.CreateAsync(ValidDto(), "user@test.com", "Test User");

        Assert.NotNull(captured);
        var history = Assert.Single(captured!.StatusHistories);
        Assert.Equal("Received", history.Status);
        Assert.Equal("Test User", history.ChangedBy);
    }

    [Fact]
    public async Task CreateAsync_ThrowsValidation_WhenNameWhitespace()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(
            () => _sut.CreateAsync(ValidDto(name: "   "), "u@t.com", "U"));
        Assert.Contains("Name is required", ex.Message);
    }

    [Fact]
    public async Task CreateAsync_ThrowsValidation_WhenNameTooLong()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(
            () => _sut.CreateAsync(ValidDto(name: new string('x', 256)), "u@t.com", "U"));
        Assert.Contains("255 characters", ex.Message);
    }

    [Fact]
    public async Task CreateAsync_ThrowsValidation_WhenInvalidDocumentType()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(
            () => _sut.CreateAsync(ValidDto(docType: "Bad"), "u@t.com", "U"));
        Assert.Contains("Document type must be one of", ex.Message);
    }

    [Fact]
    public async Task CreateAsync_ThrowsValidation_WhenDateInFuture()
    {
        var futureDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5));
        var ex = await Assert.ThrowsAsync<ValidationException>(
            () => _sut.CreateAsync(ValidDto(dateReceived: futureDate), "u@t.com", "U"));
        Assert.Contains("future", ex.Message);
    }

    [Fact]
    public async Task CreateAsync_ThrowsValidation_WhenNotesTooLong()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(
            () => _sut.CreateAsync(ValidDto(notes: new string('x', 2001)), "u@t.com", "U"));
        Assert.Contains("2000 characters", ex.Message);
    }

    [Theory]
    [InlineData("Policy")]
    [InlineData("Requirement")]
    [InlineData("Prototype")]
    [InlineData("Test Plan")]
    [InlineData("Test Case")]
    public async Task CreateAsync_AcceptsAllValidDocumentTypes(string docType)
    {
        _repo.CreateAsync(Arg.Any<Document>()).Returns(ci =>
        {
            ci.Arg<Document>().Id = 1;
            return ci.Arg<Document>();
        });
        var returnDoc = MakeDocument();
        returnDoc.DocumentType = docType;
        _repo.GetByIdAsync(1).Returns(returnDoc);

        var result = await _sut.CreateAsync(ValidDto(docType: docType), "u@t.com", "U");

        Assert.Equal(docType, result.DocumentType);
    }

    // ── GetAll ──────────────────────────────────────────────

    [Fact]
    public async Task GetAllAsync_ReturnsMappedDtos()
    {
        var docs = new List<Document> { MakeDocument(1), MakeDocument(2) };
        docs[1].Name = "Second";
        _repo.GetAllAsync(null, null, "date", "desc").Returns(docs);

        var result = await _sut.GetAllAsync(null, null, "date", "desc");

        Assert.Equal(2, result.Count);
        Assert.Equal("Test Doc", result[0].Name);
        Assert.Equal("Second", result[1].Name);
    }

    [Fact]
    public async Task GetAllAsync_UsesDefaultSortParameters()
    {
        _repo.GetAllAsync(null, null, "date", "desc").Returns(new List<Document>());

        await _sut.GetAllAsync(null, null, null, null);

        await _repo.Received(1).GetAllAsync(null, null, "date", "desc");
    }

    // ── GetById ─────────────────────────────────────────────

    [Fact]
    public async Task GetByIdAsync_ReturnsNull_WhenNotFound()
    {
        _repo.GetByIdAsync(99).Returns((Document?)null);

        Assert.Null(await _sut.GetByIdAsync(99));
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsMappedDto()
    {
        _repo.GetByIdAsync(1).Returns(MakeDocument());

        var result = await _sut.GetByIdAsync(1);

        Assert.NotNull(result);
        Assert.Equal(1, result!.Id);
        Assert.Equal("Test Doc", result.Name);
        Assert.Single(result.StatusHistory);
    }

    // ── UpdateStatus ────────────────────────────────────────

    [Fact]
    public async Task UpdateStatusAsync_AdvancesToNextStatus()
    {
        var doc = MakeDocument(1, "Received");
        _repo.GetByIdAsync(1).Returns(doc);

        var result = await _sut.UpdateStatusAsync(1, new UpdateStatusDto(), "u@t.com", "U");

        Assert.NotNull(result);
        Assert.Equal("Under Review", result!.CurrentStatus);
    }

    [Fact]
    public async Task UpdateStatusAsync_AddsStatusHistoryEntry()
    {
        var doc = MakeDocument(1, "Received");
        _repo.GetByIdAsync(1).Returns(doc);

        await _sut.UpdateStatusAsync(1, new UpdateStatusDto { Comment = "Advancing" }, "u@t.com", "U");

        Assert.Equal(2, doc.StatusHistories.Count);
        var latest = doc.StatusHistories.Last();
        Assert.Equal("Under Review", latest.Status);
        Assert.Equal("Advancing", latest.Comment);
        Assert.Equal("U", latest.ChangedBy);
    }

    [Fact]
    public async Task UpdateStatusAsync_AdvancesThroughFullSequence()
    {
        var doc = MakeDocument(1, "Received");
        _repo.GetByIdAsync(1).Returns(doc);

        var expected = new[] { "Under Review", "Feedback Sent", "Response Received", "Closed" };
        foreach (var status in expected)
        {
            await _sut.UpdateStatusAsync(1, new UpdateStatusDto(), "u@t.com", "U");
            Assert.Equal(status, doc.CurrentStatus);
        }
    }

    [Fact]
    public async Task UpdateStatusAsync_ReturnsNull_WhenDocumentNotFound()
    {
        _repo.GetByIdAsync(99).Returns((Document?)null);

        Assert.Null(await _sut.UpdateStatusAsync(99, new UpdateStatusDto(), "u@t.com", "U"));
    }

    [Fact]
    public async Task UpdateStatusAsync_ThrowsInvalidTransition_WhenAlreadyClosed()
    {
        _repo.GetByIdAsync(1).Returns(MakeDocument(1, "Closed"));

        await Assert.ThrowsAsync<InvalidStatusTransitionException>(
            () => _sut.UpdateStatusAsync(1, new UpdateStatusDto(), "u@t.com", "U"));
    }
}
