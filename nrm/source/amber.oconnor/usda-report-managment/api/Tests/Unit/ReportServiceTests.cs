using Xunit;
using System.Security.Claims;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Logging;
using NSubstitute;
using UsdaReportManagement.Api.Auth;
using UsdaReportManagement.Api.Data;
using UsdaReportManagement.Api.Models;
using UsdaReportManagement.Api.Services;

namespace UsdaReportManagement.Tests.Unit;

// ============================================================
// ReportService tests (tests 1–7)
// Uses EF Core InMemory provider — no mocks for DbContext.
// ============================================================
public class ReportServiceTests : IDisposable
{
    private readonly AppDbContext _db;
    private readonly ReportService _sut;

    public ReportServiceTests()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()) // unique DB per test
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;

        _db = new AppDbContext(options);
        _sut = new ReportService(_db);
    }

    public void Dispose() => _db.Dispose();

    // ── Helpers ──────────────────────────────────────────────

    private static UsdaReport MakeReport(string name, string status = "Active") => new()
    {
        ReportId = Guid.NewGuid(),
        ReportName = name,
        ReportProgram = "MPR",
        UsdaCategory = "Livestock",
        SourceUrl = "https://usda.example.com",
        Description = null,
        Frequency = "Weekly",
        DataStartDate = new DateOnly(2024, 1, 1),
        Status = status,
        AddedDate = DateTimeOffset.UtcNow,
        AddedByUpn = "seed@test.com",
        AddedByDisplayName = "Seed User",
        SlugId = "MPR-9999",
        SlugNumber = "#0001"
    };

    private static AddReportRequest MakeRequest(string name = "USDA Cattle Report") => new(
        ReportName: name,
        ReportProgram: "MPR",
        UsdaCategory: "Livestock",
        SourceUrl: "https://usda.example.com",
        Description: null,
        Frequency: "Weekly",
        DataStartDate: new DateOnly(2024, 1, 1)
    );

    private static UserIdentity TestUser { get; } = new("tester@seaboard.com", "Test User");

    // ── 1. GetActiveAsync ────────────────────────────────────

    [Fact]
    public async Task GetActiveAsync_Returns_OnlyActiveReports()
    {
        // Arrange
        _db.UsdaReports.AddRange(
            MakeReport("Active Report One",   "Active"),
            MakeReport("Active Report Two",   "Active"),
            MakeReport("Inactive Report One", "Inactive"));
        await _db.SaveChangesAsync();

        // Act
        var result = await _sut.GetActiveAsync();

        // Assert
        result.Should().HaveCount(2);
        result.Should().OnlyContain(r => r.Status == "Active");
    }

    // ── 2. GetInactiveAsync ──────────────────────────────────

    [Fact]
    public async Task GetInactiveAsync_Returns_OnlyInactiveReports()
    {
        // Arrange
        var inactive = MakeReport("Inactive Report", "Inactive");
        _db.UsdaReports.Add(inactive);
        _db.ReportInactivations.Add(new ReportInactivation
        {
            InactivationId = Guid.NewGuid(),
            ReportId = inactive.ReportId,
            InactivatedDate = DateTimeOffset.UtcNow,
            InactivatedByUpn = "admin@seaboard.com",
            InactivatedByDisplayName = "Admin",
            Reason = "No longer published"
        });
        _db.UsdaReports.Add(MakeReport("Active Report", "Active"));
        await _db.SaveChangesAsync();

        // Act
        var result = await _sut.GetInactiveAsync();

        // Assert
        result.Should().HaveCount(1);
        result.First().ReportName.Should().Be("Inactive Report");
        result.First().Inactivation.Should().NotBeNull();
    }

    // ── 3. AddAsync — valid request ──────────────────────────

    [Fact]
    public async Task AddAsync_ValidRequest_CreatesReport()
    {
        // Arrange
        var request = MakeRequest("MPR Cattle On Feed");

        // Act
        var result = await _sut.AddAsync(request, TestUser);

        // Assert
        result.ReportName.Should().Be("MPR Cattle On Feed");
        result.Status.Should().Be("Active");
        result.AddedByUpn.Should().Be(TestUser.Upn);
        result.ReportId.Should().NotBeEmpty();

        var savedInDb = await _db.UsdaReports.FindAsync(result.ReportId);
        savedInDb.Should().NotBeNull();
    }

    // ── 4. AddAsync — duplicate name ─────────────────────────

    [Fact]
    public async Task AddAsync_DuplicateName_Throws()
    {
        // Arrange — seed with mixed-case name
        _db.UsdaReports.Add(MakeReport("Cattle On Feed"));
        await _db.SaveChangesAsync();

        // Different case to prove the case-insensitive check is enforced
        var request = MakeRequest("cattle on feed");

        // Act
        var act = async () => await _sut.AddAsync(request, TestUser);

        // Assert
        await act.Should().ThrowAsync<DuplicateReportNameException>();
    }

    // ── 5. InactivateAsync — valid ───────────────────────────

    [Fact]
    public async Task InactivateAsync_Valid_SetsInactiveAndCreatesAuditRecord()
    {
        // Arrange
        var report = MakeReport("Report To Inactivate", "Active");
        _db.UsdaReports.Add(report);
        await _db.SaveChangesAsync();

        // Act
        await _sut.InactivateAsync(report.ReportId, "Superseded by new report", TestUser);

        // Assert — status update
        var updated = await _db.UsdaReports.FindAsync(report.ReportId);
        updated!.Status.Should().Be("Inactive");

        // Assert — audit record created in the same call
        var audit = await _db.ReportInactivations
            .FirstOrDefaultAsync(i => i.ReportId == report.ReportId);
        audit.Should().NotBeNull();
        audit!.Reason.Should().Be("Superseded by new report");
        audit.InactivatedByUpn.Should().Be(TestUser.Upn);
        audit.InactivatedByDisplayName.Should().Be(TestUser.DisplayName);
    }

    // ── 6. InactivateAsync — already inactive ────────────────

    [Fact]
    public async Task InactivateAsync_AlreadyInactive_Throws()
    {
        // Arrange
        var report = MakeReport("Already Inactive Report", "Inactive");
        _db.UsdaReports.Add(report);
        await _db.SaveChangesAsync();

        // Act
        var act = async () => await _sut.InactivateAsync(report.ReportId, "Again", TestUser);

        // Assert
        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*already inactive*");
    }

    // ── 7. InactivateAsync — not found ───────────────────────

    [Fact]
    public async Task InactivateAsync_NotFound_Throws()
    {
        // Arrange
        var missingId = Guid.NewGuid();

        // Act
        var act = async () => await _sut.InactivateAsync(missingId, "Any reason", TestUser);

        // Assert
        await act.Should().ThrowAsync<ReportNotFoundException>();
    }
}

// ============================================================
// FabricServiceStub tests (test 8)
// NSubstitute used only for ILogger — not for the stub itself.
// ============================================================
public class FabricServiceStubTests
{
    // ── 8. TriggerNotebookAsync — returns non-null run ID ────

    [Fact]
    public async Task FabricStub_TriggerNotebook_ReturnsNonNull()
    {
        // Arrange
        var logger = Substitute.For<ILogger<FabricServiceStub>>();
        var stub = new FabricServiceStub(logger);

        // Act
        var result = await stub.TriggerNotebookAsync(Guid.NewGuid(), "LM_CT150");

        // Assert
        result.Should().NotBeNullOrEmpty();
        result.Should().StartWith("FAB-STUB-");
    }

    [Fact]
    public async Task FabricStub_TriggerNotebook_WithDateParams_ReturnsNonNull()
    {
        // Arrange
        var logger = Substitute.For<ILogger<FabricServiceStub>>();
        var stub = new FabricServiceStub(logger);

        // Act
        var result = await stub.TriggerNotebookAsync(
            Guid.NewGuid(),
            "LM_HG201",
            startDate: "2026-04-01",
            endDate: "2026-04-15");

        // Assert
        result.Should().NotBeNullOrEmpty();
        result.Should().StartWith("FAB-STUB-");
    }
}

// ============================================================
// SwaAuthExtensions tests (test 9)
// NOTE: GetUserIdentity reads from HttpContext.User (ClaimsPrincipal),
// not from the raw X-MS-CLIENT-PRINCIPAL header — SWA middleware
// performs the Base64 decode before the extension method is reached.
// HttpContext is substituted via NSubstitute (it is abstract).
// ============================================================
public class SwaAuthExtensionsTests
{
    // ── 9. GetUserIdentity — valid claims → extracts UPN ────

    [Fact]
    public void GetUserIdentity_ValidPreferredUsernameClaim_ReturnsUpnAndDisplayName()
    {
        // Arrange — build an authenticated ClaimsPrincipal with SWA-style claims
        var claimsIdentity = new ClaimsIdentity(
            new[]
            {
                new Claim("preferred_username", "user@seaboard.com"),
                new Claim("name", "Amber O'Connor")
            },
            authenticationType: "Bearer"); // non-null → IsAuthenticated = true

        var principal = new ClaimsPrincipal(claimsIdentity);

        var httpContext = Substitute.For<HttpContext>();
        httpContext.User.Returns(principal);

        // Act
        var identity = httpContext.GetUserIdentity();

        // Assert
        identity.Should().NotBeNull();
        identity!.Upn.Should().Be("user@seaboard.com");
        identity.DisplayName.Should().Be("Amber O'Connor");
    }
}
