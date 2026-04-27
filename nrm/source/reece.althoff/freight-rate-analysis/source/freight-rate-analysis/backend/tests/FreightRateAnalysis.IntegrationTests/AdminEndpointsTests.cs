using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace FreightRateAnalysis.IntegrationTests;

// NOTE: Tests are ordered reads-first, writes-after to minimize static-store interference.
// The mock repositories use static backing stores (Phase 1 PoC design), so mutations from
// writes persist across tests within the same process.  xUnit runs methods within a class
// in definition order in practice; that ordering assumption is relied upon here.

public class AdminEndpointsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public AdminEndpointsTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    // ── GET /api/admin/model-settings ────────────────────────────────────────
    // Task 47

    [Fact]
    public async Task GetModelSettings_Returns200()
    {
        var response = await _client.GetAsync("/api/admin/model-settings");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetModelSettings_HasLaneDataWindowMonthsProperty()
    {
        // Seed data (SeedData.ModelSettings) sets LaneDataWindowMonths = 3.
        var response = await _client.GetAsync("/api/admin/model-settings");
        response.EnsureSuccessStatusCode();

        var content = await response.Content.ReadAsStringAsync();
        var settings = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(settings.TryGetProperty("laneDataWindowMonths", out var months),
            "Expected 'laneDataWindowMonths' property");
        Assert.Equal(JsonValueKind.Number, months.ValueKind);
    }

    [Fact]
    public async Task GetModelSettings_LaneDataWindowMonths_IsWithinValidRange()
    {
        // PUT validation enforces 1–60, so the value must be in that range regardless
        // of whether it was seeded (seed = 3) or previously saved by another test.
        var response = await _client.GetAsync("/api/admin/model-settings");
        response.EnsureSuccessStatusCode();

        var content = await response.Content.ReadAsStringAsync();
        var settings = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(settings.TryGetProperty("laneDataWindowMonths", out var months),
            "Expected 'laneDataWindowMonths' property");
        var value = months.GetInt32();
        Assert.InRange(value, 1, 60);
    }

    // ── GET /api/admin/model-runs ─────────────────────────────────────────────
    // Task 51

    [Fact]
    public async Task GetModelRuns_Returns200WithArray()
    {
        var response = await _client.GetAsync("/api/admin/model-runs");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var runs = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(runs);
        Assert.NotEmpty(runs);
    }

    [Fact]
    public async Task GetModelRuns_EachRunHasStatusProperty()
    {
        var response = await _client.GetAsync("/api/admin/model-runs");
        response.EnsureSuccessStatusCode();

        var content = await response.Content.ReadAsStringAsync();
        var runs = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(runs);
        Assert.All(runs, run =>
        {
            Assert.True(run.TryGetProperty("status", out var status), "Expected 'status' property");
            Assert.Equal(JsonValueKind.String, status.ValueKind);
        });
    }

    // ── GET /api/admin/schedule ───────────────────────────────────────────────
    // Task 51

    [Fact]
    public async Task GetSchedule_Returns200WithAutoRunEnabledAndScheduleExpression()
    {
        var response = await _client.GetAsync("/api/admin/schedule");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var schedule = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(schedule.TryGetProperty("autoRunEnabled", out _),
            "Expected 'autoRunEnabled' property");
        Assert.True(schedule.TryGetProperty("scheduleExpression", out var expr),
            "Expected 'scheduleExpression' property");
        Assert.False(string.IsNullOrWhiteSpace(expr.GetString()),
            "Expected non-empty 'scheduleExpression'");
    }

    // ── GET /api/admin/model-runs/{runId}/results/download ───────────────────
    // Task 51

    [Fact]
    public async Task GetModelRunResultsDownload_Returns200WithCsvContentType()
    {
        var response = await _client.GetAsync("/api/admin/model-runs/run-001/results/download");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(response.Content.Headers.ContentType);
        Assert.Equal("text/csv", response.Content.Headers.ContentType.MediaType);
    }

    [Fact]
    public async Task GetModelRunResultsDownload_CsvBodyContainsHeader()
    {
        var response = await _client.GetAsync("/api/admin/model-runs/run-001/results/download");
        response.EnsureSuccessStatusCode();

        var body = await response.Content.ReadAsStringAsync();

        Assert.Contains("CustomerNumber,OriginLocationId,Rate", body);
    }

    // ── GET /api/admin/users ──────────────────────────────────────────────────
    // Task 55

    [Fact]
    public async Task GetUsers_Returns200WithAtLeastThreeUsers()
    {
        // Seed _active: user-001 (Reece), user-002 (Jane), user-003 (Bob) = 3.
        var response = await _client.GetAsync("/api/admin/users");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var users = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(users);
        Assert.True(users.Length >= 3, $"Expected at least 3 users, got {users.Length}");

        foreach (var user in users)
        {
            Assert.True(user.TryGetProperty("userId", out _), "Expected 'userId' property");
            Assert.True(user.TryGetProperty("displayName", out _), "Expected 'displayName' property");
            Assert.True(user.TryGetProperty("email", out _), "Expected 'email' property");
        }
    }

    // ── GET /api/admin/users/search ───────────────────────────────────────────
    // Task 55

    [Fact]
    public async Task SearchUsers_ByName_ReturnsResultsContainingQueryMatch()
    {
        // "Alice Brown" (user-004) is in the search pool but not in active list.
        var response = await _client.GetAsync("/api/admin/users/search?q=Alice");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var users = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(users);
        Assert.NotEmpty(users);
        Assert.Contains(users, u =>
            u.TryGetProperty("displayName", out var name) &&
            name.GetString()!.Contains("Alice", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task SearchUsers_EmptyQuery_Returns200EmptyArray()
    {
        var response = await _client.GetAsync("/api/admin/users/search?q=");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var users = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(users);
        Assert.Empty(users);
    }

    // ── GET /api/admin/lumper-customers ──────────────────────────────────────
    // Task 59

    [Fact]
    public async Task GetLumperCustomers_Returns200WithArray()
    {
        var response = await _client.GetAsync("/api/admin/lumper-customers");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var lumpers = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(lumpers);
        Assert.NotEmpty(lumpers);
    }

    [Fact]
    public async Task GetLumperCustomers_HasAtLeastOneEntryWithExpectedLevel()
    {
        // Seed: 10008 (ShipTo), 10009-P (Parent).
        var response = await _client.GetAsync("/api/admin/lumper-customers");
        response.EnsureSuccessStatusCode();

        var content = await response.Content.ReadAsStringAsync();
        var lumpers = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(lumpers);
        Assert.Contains(lumpers, l =>
            l.TryGetProperty("level", out var level) &&
            (level.GetString() == "Parent" || level.GetString() == "ShipTo"));
    }

    // ── PUT /api/admin/model-settings — mutations ─────────────────────────────
    // Task 47

    [Fact]
    public async Task PutModelSettings_ValidDto_Returns204()
    {
        var dto = new
        {
            laneDataWindowMonths        = 12,
            minimumLoadCount            = 5,
            minWeightLbs                = 10000.0,
            stdDevLimitLaneHistory      = 2.5,
            marketAdjustmentFactor      = 0.1,
            customerDataWindowMonths    = 13,
            stdDevLimitCustomerHistory  = 1.0,
            fullTlWeightMinLbs          = 38500.0,
            dieselSurchargeRpmThreshold = 3.20,
            fscRatePerMile              = 0.479,
            autoRunEnabled              = false,
            scheduleExpression          = "0 2 * * 1"
        };

        var response = await _client.PutAsJsonAsync("/api/admin/model-settings", dto);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task PutModelSettings_ThenGetReturnsUpdatedValue()
    {
        // Arrange — PUT a distinctive value (15) that differs from seed (3) and prior test (12).
        var dto = new
        {
            laneDataWindowMonths        = 15,
            minimumLoadCount            = 5,
            minWeightLbs                = 10000.0,
            stdDevLimitLaneHistory      = 2.5,
            marketAdjustmentFactor      = 0.1,
            customerDataWindowMonths    = 13,
            stdDevLimitCustomerHistory  = 1.0,
            fullTlWeightMinLbs          = 38500.0,
            dieselSurchargeRpmThreshold = 3.20,
            fscRatePerMile              = 0.479,
            autoRunEnabled              = false,
            scheduleExpression          = "0 2 * * 1"
        };

        var putResponse = await _client.PutAsJsonAsync("/api/admin/model-settings", dto);
        Assert.Equal(HttpStatusCode.NoContent, putResponse.StatusCode);

        // Act
        var getResponse = await _client.GetAsync("/api/admin/model-settings");
        getResponse.EnsureSuccessStatusCode();

        var content = await getResponse.Content.ReadAsStringAsync();
        var settings = JsonSerializer.Deserialize<JsonElement>(content);

        // Assert
        Assert.True(settings.TryGetProperty("laneDataWindowMonths", out var months),
            "Expected 'laneDataWindowMonths' property");
        Assert.Equal(15, months.GetInt32());
    }

    [Fact]
    public async Task PutModelSettings_LaneDataWindowMonthsZero_Returns400()
    {
        var dto = new
        {
            laneDataWindowMonths        = 0,    // invalid: must be >= 1
            minimumLoadCount            = 5,
            minWeightLbs                = 10000.0,
            stdDevLimitLaneHistory      = 2.5,
            marketAdjustmentFactor      = 0.1,
            customerDataWindowMonths    = 13,
            stdDevLimitCustomerHistory  = 1.0,
            fullTlWeightMinLbs          = 38500.0,
            dieselSurchargeRpmThreshold = 3.20,
            fscRatePerMile              = 0.479,
            autoRunEnabled              = false,
            scheduleExpression          = "0 2 * * 1"
        };

        var response = await _client.PutAsJsonAsync("/api/admin/model-settings", dto);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task PutModelSettings_MarketAdjustmentFactorOutOfRange_Returns400()
    {
        var dto = new
        {
            laneDataWindowMonths        = 12,
            minimumLoadCount            = 5,
            minWeightLbs                = 10000.0,
            stdDevLimitLaneHistory      = 2.5,
            marketAdjustmentFactor      = 0.99,  // invalid: must be <= 0.50
            customerDataWindowMonths    = 13,
            stdDevLimitCustomerHistory  = 1.0,
            fullTlWeightMinLbs          = 38500.0,
            dieselSurchargeRpmThreshold = 3.20,
            fscRatePerMile              = 0.479,
            autoRunEnabled              = false,
            scheduleExpression          = "0 2 * * 1"
        };

        var response = await _client.PutAsJsonAsync("/api/admin/model-settings", dto);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task PutModelSettings_MinimumLoadCountOutOfRange_Returns400()
    {
        var dto = new
        {
            laneDataWindowMonths        = 12,
            minimumLoadCount            = 99,   // invalid: must be <= 20
            minWeightLbs                = 10000.0,
            stdDevLimitLaneHistory      = 2.5,
            marketAdjustmentFactor      = 0.1,
            customerDataWindowMonths    = 13,
            stdDevLimitCustomerHistory  = 1.0,
            fullTlWeightMinLbs          = 38500.0,
            dieselSurchargeRpmThreshold = 3.20,
            fscRatePerMile              = 0.479,
            autoRunEnabled              = false,
            scheduleExpression          = "0 2 * * 1"
        };

        var response = await _client.PutAsJsonAsync("/api/admin/model-settings", dto);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // ── PUT /api/admin/schedule ───────────────────────────────────────────────
    // Task 51

    [Fact]
    public async Task PutSchedule_ValidDto_Returns204()
    {
        var dto = new { autoRunEnabled = true, scheduleExpression = "0 6 * * *" };

        var response = await _client.PutAsJsonAsync("/api/admin/schedule", dto);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    // ── POST /api/admin/model-runs ────────────────────────────────────────────
    // Task 51

    [Fact]
    public async Task PostModelRun_Returns200WithRunId()
    {
        var response = await _client.PostAsync("/api/admin/model-runs", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var result = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(result.TryGetProperty("runId", out var runId), "Expected 'runId' property");
        Assert.False(string.IsNullOrWhiteSpace(runId.GetString()), "Expected non-empty 'runId'");
    }

    // ── POST /api/admin/users ─────────────────────────────────────────────────
    // Task 55

    [Fact]
    public async Task PostUser_ValidUserId_Returns200WithUserObject()
    {
        // user-004 (Alice Brown) is in the search pool but not in active list initially.
        var dto = new { userId = "user-004" };

        var response = await _client.PostAsJsonAsync("/api/admin/users", dto);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var user = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(user.TryGetProperty("userId", out var id), "Expected 'userId' property");
        Assert.Equal("user-004", id.GetString());
    }

    // ── DELETE /api/admin/users/{userId} ──────────────────────────────────────
    // Task 55

    [Fact]
    public async Task DeleteUser_SelfRemoval_Returns400()
    {
        // No X-MS-CLIENT-PRINCIPAL-ID header → endpoint defaults to "user-001".
        // Deleting oneself must return 400 Bad Request.
        var response = await _client.DeleteAsync("/api/admin/users/user-001");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task DeleteUser_WithMultipleAdmins_Returns204()
    {
        // Seed has 2 admins (user-001, user-002). Removing user-002 leaves 1 admin — allowed.
        var response = await _client.DeleteAsync("/api/admin/users/user-002");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    // ── DELETE /api/admin/lumper-customers/{customerNumber} ──────────────────
    // Task 59

    [Fact]
    public async Task DeleteLumperCustomer_Returns204()
    {
        // 10008 is seeded as a ShipTo lumper customer.
        var response = await _client.DeleteAsync("/api/admin/lumper-customers/10008");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }
}
