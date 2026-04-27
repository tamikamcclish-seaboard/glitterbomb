using Xunit;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using NSubstitute;
using UsdaReportManagement.Api.Data;
using UsdaReportManagement.Api.Models;
using UsdaReportManagement.Api.Services;

namespace UsdaReportManagement.Tests.Integration;

// =============================================================================
// ReportsEndpointsTests — WebApplicationFactory integration tests
//
// Authentication strategy
// ─────────────────────────────────────────────────────────────────────────────
// DevAuthMiddleware is registered in Program.cs ONLY when the environment is
// "Development". When active and no X-MS-CLIENT-PRINCIPAL header is present it
// injects a mock ClaimsPrincipal (authenticationType="DevAuth", includes
// preferred_username + name + userDetails claims) so GetUserIdentity() returns
// a non-null UserIdentity and RequireAuthFilter lets the request through.
//
// CreateDevFactory()    → environment = "Development"
//                         → DevAuthMiddleware active → all requests authenticated
//                         → use for every test EXCEPT the 401 case
//
// CreateNonDevFactory() → environment = "Testing"
//                         → DevAuthMiddleware NOT added to pipeline
//                         → requests without X-MS-CLIENT-PRINCIPAL are anonymous
//                         → RequireAuthFilter returns 401
//                         → use for GetActiveReports_Unauthenticated_Returns401
// =============================================================================

public class ReportsEndpointsTests
{
    // ═══════════════════════════════════════════════════════════════════════
    // Factory Helpers
    // ═══════════════════════════════════════════════════════════════════════

    private static WebApplicationFactory<Program> CreateDevFactory()
    {
        var dbName = Guid.NewGuid().ToString();
        var fabricStub = BuildFabricStub();

        return new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Development");
            builder.ConfigureTestServices(services =>
            {
                ReplaceDbContext(services, dbName);
                ReplaceService<IFabricService>(services, fabricStub);
            });
        });
    }

    private static WebApplicationFactory<Program> CreateNonDevFactory()
    {
        var dbName = Guid.NewGuid().ToString();
        var fabricStub = BuildFabricStub();

        return new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureTestServices(services =>
            {
                ReplaceDbContext(services, dbName);
                ReplaceService<IFabricService>(services, fabricStub);
            });
        });
    }

    private static IFabricService BuildFabricStub()
    {
        var stub = Substitute.For<IFabricService>();
        stub.TriggerNotebookAsync(
                Arg.Any<Guid>(),
                Arg.Any<string>(),
                Arg.Any<string?>(),
                Arg.Any<string?>(),
                Arg.Any<CancellationToken>())
            .Returns("fake-run-id-123");
        return stub;
    }

    private static void ReplaceDbContext(IServiceCollection services, string dbName)
    {
        // EF Core 9 registers the options action as IDbContextOptionsConfiguration<TContext>.
        // If we only remove DbContextOptions<AppDbContext>, the SqlServer action is still applied.
        // Remove ALL DbContext-related descriptors for AppDbContext.
        var toRemove = services
            .Where(d =>
                d.ServiceType == typeof(DbContextOptions<AppDbContext>) ||
                d.ServiceType == typeof(AppDbContext) ||
                (d.ServiceType.IsGenericType &&
                 d.ServiceType.GetGenericArguments().FirstOrDefault() == typeof(AppDbContext)))
            .ToList();
        foreach (var d in toRemove)
            services.Remove(d);

        services.AddDbContext<AppDbContext>(opts =>
            opts.UseInMemoryDatabase(dbName)
                .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)));
    }

    private static void ReplaceService<TService>(IServiceCollection services, TService implementation)
        where TService : class
    {
        var existing = services.FirstOrDefault(s => s.ServiceType == typeof(TService));
        if (existing is not null) services.Remove(existing);
        services.AddSingleton(implementation);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // Seed Helpers
    // ═══════════════════════════════════════════════════════════════════════

    private static async Task SeedReportAsync(WebApplicationFactory<Program> factory, UsdaReport report)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.UsdaReports.Add(report);
        await db.SaveChangesAsync();
    }

    private static UsdaReport MakeReport(string name, string status = "Active") => new()
    {
        ReportId = Guid.NewGuid(),
        ReportName = name,
        ReportProgram = "MPR",
        UsdaCategory = "Livestock",
        SourceUrl = "https://usda.example.com",
        Frequency = "Weekly",
        DataStartDate = new DateOnly(2024, 1, 1),
        Status = status,
        AddedDate = DateTimeOffset.UtcNow,
        AddedByUpn = "seed@test.com",
        AddedByDisplayName = "Seed User",
        SlugId = "MPR-9001",
        SlugNumber = "#0001"
    };

    private static AddReportRequest ValidAddRequest(string name = "Weekly Cattle Summary") => new(
        ReportName: name,
        ReportProgram: "MPR",
        UsdaCategory: "Livestock",
        SourceUrl: "https://usda.example.com/cattle",
        Description: null,
        Frequency: "Weekly",
        DataStartDate: new DateOnly(2024, 1, 1)
    );

    // ═══════════════════════════════════════════════════════════════════════
    // GET /api/reports
    // ═══════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task GetActiveReports_Authenticated_Returns200()
    {
        // Arrange — DevAuthMiddleware injects mock identity; no auth header needed.
        using var factory = CreateDevFactory();
        await SeedReportAsync(factory, MakeReport("Hog Price Weekly"));
        var client = factory.CreateClient();

        // Act
        var response = await client.GetAsync("/api/reports");

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await response.Content.ReadFromJsonAsync<List<JsonElement>>();
        body.Should().NotBeNull().And.HaveCount(1);
    }

    [Fact]
    public async Task GetActiveReports_Unauthenticated_Returns401()
    {
        // Arrange — Testing environment: DevAuthMiddleware is NOT in the pipeline.
        // No X-MS-CLIENT-PRINCIPAL header → anonymous → RequireAuthFilter returns 401.
        using var factory = CreateNonDevFactory();
        var client = factory.CreateClient();

        // Act
        var response = await client.GetAsync("/api/reports");

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // POST /api/reports
    // ═══════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task AddReport_ValidRequest_Returns201()
    {
        // Arrange
        using var factory = CreateDevFactory();
        var client = factory.CreateClient();

        // Act
        var response = await client.PostAsJsonAsync("/api/reports", ValidAddRequest());

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var body = await response.Content.ReadFromJsonAsync<UsdaReport>();
        body.Should().NotBeNull();
        body!.ReportName.Should().Be("Weekly Cattle Summary");
        body.ReportId.Should().NotBe(Guid.Empty);
    }

    [Fact]
    public async Task AddReport_MissingRequiredField_Returns400()
    {
        // Arrange — ReportProgram is intentionally omitted (required; must be "MPR" or "MARS").
        // FluentValidation catches the missing value and returns 400.
        using var factory = CreateDevFactory();
        var client = factory.CreateClient();

        var badPayload = new
        {
            ReportName = "Incomplete Cattle Report",
            // ReportProgram intentionally omitted
            UsdaCategory = "Livestock",
            SourceUrl = "https://usda.example.com/cattle",
            Frequency = "Weekly",
            DataStartDate = "2024-01-01"
        };

        // Act
        var response = await client.PostAsJsonAsync("/api/reports", badPayload);

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task AddReport_DuplicateName_Returns409()
    {
        // Arrange — seed report, then POST with the same name.
        using var factory = CreateDevFactory();
        await SeedReportAsync(factory, MakeReport("Duplicate Report Name"));
        var client = factory.CreateClient();

        // Act
        var response = await client.PostAsJsonAsync("/api/reports", ValidAddRequest("Duplicate Report Name"));

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // POST /api/reports/{id}/inactivate
    // ═══════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task InactivateReport_ValidRequest_Returns200()
    {
        // Arrange
        var reportId = Guid.NewGuid();
        var report = MakeReport("Cattle Weekly");
        report.ReportId = reportId;

        using var factory = CreateDevFactory();
        await SeedReportAsync(factory, report);
        var client = factory.CreateClient();

        // Act
        var response = await client.PostAsJsonAsync(
            $"/api/reports/{reportId}/inactivate",
            new InactivateReportRequest("Discontinued per regulatory change."));

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task InactivateReport_UnknownId_Returns404()
    {
        // Arrange — no seeded report; random Guid guarantees no match.
        using var factory = CreateDevFactory();
        var client = factory.CreateClient();

        // Act
        var response = await client.PostAsJsonAsync(
            $"/api/reports/{Guid.NewGuid()}/inactivate",
            new InactivateReportRequest("This report does not exist in the system."));

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task InactivateReport_AtomicVerification()
    {
        // Arrange
        var reportId = Guid.NewGuid();
        var report = MakeReport("Hog Movement Quarterly");
        report.ReportId = reportId;

        using var factory = CreateDevFactory();
        await SeedReportAsync(factory, report);
        var client = factory.CreateClient();

        // Act
        var response = await client.PostAsJsonAsync(
            $"/api/reports/{reportId}/inactivate",
            new InactivateReportRequest("No longer published by USDA as of Q2 2026."));
        response.EnsureSuccessStatusCode();

        // Assert — DbContext must reflect BOTH Status='Inactive' AND a matching
        //           ReportInactivation row in the same atomic operation.
        using var verifyScope = factory.Services.CreateScope();
        var db = verifyScope.ServiceProvider.GetRequiredService<AppDbContext>();

        var updated = await db.UsdaReports
            .Include(r => r.Inactivation)
            .FirstOrDefaultAsync(r => r.ReportId == reportId);

        updated.Should().NotBeNull();
        updated!.Status.Should().Be("Inactive");
        updated.Inactivation.Should().NotBeNull();
        updated.Inactivation!.ReportId.Should().Be(reportId);
        updated.Inactivation.Reason.Should().Be("No longer published by USDA as of Q2 2026.");
    }

    // ═══════════════════════════════════════════════════════════════════════
    // POST /api/reports/{id}/trigger
    // ═══════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task TriggerReport_Returns202()
    {
        // Arrange — seed a report so we can trigger it (need SlugId from DB)
        using var factory = CreateDevFactory();
        var report = MakeReport("Trigger Test Report");
        await SeedReportAsync(factory, report);
        var client = factory.CreateClient();

        // Act
        var response = await client.PostAsync(
            $"/api/reports/{report.ReportId}/trigger",
            content: null);

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.Accepted);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        body.GetProperty("runId").GetString().Should().Be("fake-run-id-123");
    }

    [Fact]
    public async Task TriggerReport_NotFound_Returns404()
    {
        // Arrange — trigger endpoint returns 404 if report doesn't exist
        using var factory = CreateDevFactory();
        var client = factory.CreateClient();

        // Act
        var response = await client.PostAsync(
            $"/api/reports/{Guid.NewGuid()}/trigger",
            content: null);

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // CORS
    // ═══════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task Preflight_FromUnknownOrigin_NotAllowed()
    {
        // Arrange — allowed origins are https://localhost:4280 and http://localhost:4280
        //            (from appsettings.json). Unknown origin must be denied ACAO header.
        using var factory = CreateDevFactory();
        var client = factory.CreateClient();

        using var request = new HttpRequestMessage(HttpMethod.Options, "/api/reports");
        request.Headers.Add("Origin", "https://evil.example.com");
        request.Headers.Add("Access-Control-Request-Method", "GET");
        request.Headers.Add("Access-Control-Request-Headers", "content-type");

        // Act
        var response = await client.SendAsync(request);

        // Assert — disallowed origin must NOT receive Access-Control-Allow-Origin header.
        response.Headers.Contains("Access-Control-Allow-Origin").Should().BeFalse();
    }
}
