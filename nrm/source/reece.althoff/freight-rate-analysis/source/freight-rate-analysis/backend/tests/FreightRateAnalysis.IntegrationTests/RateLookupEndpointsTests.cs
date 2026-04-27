using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace FreightRateAnalysis.IntegrationTests;

public class RateLookupEndpointsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public RateLookupEndpointsTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    // ── GET /api/customers/{customerNumber} ──────────────────────────────────

    [Fact]
    public async Task GetCustomer_KnownCustomer_Returns200WithCorrectNumber()
    {
        var response = await _client.GetAsync("/api/customers/10001");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var customer = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(customer.TryGetProperty("customerNumber", out var num));
        Assert.Equal("10001", num.GetString());
    }

    [Fact]
    public async Task GetCustomer_UnknownCustomer_Returns404()
    {
        var response = await _client.GetAsync("/api/customers/99999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // ── GET /api/customers/{customerNumber}/summary ──────────────────────────

    [Fact]
    public async Task GetCustomerSummary_KnownCustomerWithHistory_Returns200WithNonZeroStats()
    {
        var response = await _client.GetAsync("/api/customers/10001/summary");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var summary = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(summary.TryGetProperty("avgWeightLbs", out var avgWeight), "Expected 'avgWeightLbs' field");
        Assert.True(avgWeight.GetDouble() > 0, "Expected avgWeightLbs > 0");

        Assert.True(summary.TryGetProperty("totalLoadCount", out var loadCount), "Expected 'totalLoadCount' field");
        Assert.True(loadCount.GetInt32() > 0, "Expected totalLoadCount > 0");
    }

    [Fact]
    public async Task GetCustomerSummary_CustomerWithNoHistory_Returns200WithZeroLoadCount()
    {
        // 10006 exists in the customer list but has no lane history entries.
        // GetHistorySummaryAsync returns a non-null summary with TotalLoadCount = 0.
        var response = await _client.GetAsync("/api/customers/10006/summary");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var summary = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(summary.TryGetProperty("totalLoadCount", out var loadCount), "Expected 'totalLoadCount' field");
        Assert.Equal(0, loadCount.GetInt32());
    }

    // ── GET /api/customers/{customerNumber}/weight-history ───────────────────

    [Fact]
    public async Task GetWeightHistory_KnownCustomerWithHistory_Returns200WithFourWindows()
    {
        var response = await _client.GetAsync("/api/customers/10001/weight-history");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var windows = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(windows);
        Assert.Equal(4, windows.Length);
    }

    [Fact]
    public async Task GetWeightHistory_CustomerWithNoHistory_Returns200WithFourZeroWindows()
    {
        // GetWeightHistoryAsync always returns one window per interval (13/26/39/52 wks).
        // For 10006 (no loads) each window has LoadCount = 0.
        var response = await _client.GetAsync("/api/customers/10006/weight-history");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var windows = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(windows);
        Assert.Equal(4, windows.Length);
        Assert.All(windows, w =>
        {
            Assert.True(w.TryGetProperty("loadCount", out var lc), "Expected 'loadCount' field");
            Assert.Equal(0, lc.GetInt32());
        });
    }

    // ── GET /api/customers/{customerNumber}/shipment-history ─────────────────

    [Fact]
    public async Task GetShipmentHistory_KnownCustomerWithHistory_Returns200WithNonEmptyArray()
    {
        var response = await _client.GetAsync("/api/customers/10001/shipment-history");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var shipments = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(shipments);
        Assert.NotEmpty(shipments);
    }

    [Fact]
    public async Task GetShipmentHistory_CustomerWithNoHistory_Returns200WithEmptyArray()
    {
        var response = await _client.GetAsync("/api/customers/10006/shipment-history");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var shipments = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(shipments);
        Assert.Empty(shipments);
    }

    // ── GET /api/customers/{customerNumber}/rate-card ────────────────────────

    [Fact]
    public async Task GetRateCard_FtlCustomer_Returns200WithThreeRowsAndZeroM()
    {
        // 10001: avg weight ~41,875 lbs (≥ 38,500) → FTL → M = 0.00
        var response = await _client.GetAsync("/api/customers/10001/rate-card");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var card = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(card.TryGetProperty("rows", out var rows), "Expected 'rows' field");
        Assert.Equal(3, rows.GetArrayLength());

        foreach (var row in rows.EnumerateArray())
        {
            Assert.True(row.TryGetProperty("totalRate", out var total), "Expected 'totalRate' field");
            Assert.True(total.GetDouble() > 0, "Expected totalRate > 0");

            Assert.True(row.TryGetProperty("m", out var m), "Expected 'm' field");
            Assert.Equal(0.00, m.GetDouble(), precision: 5);
        }
    }

    [Fact]
    public async Task GetRateCard_FtlCustomer_RowsContainExpectedOrigins()
    {
        var response = await _client.GetAsync("/api/customers/10001/rate-card");
        response.EnsureSuccessStatusCode();

        var content = await response.Content.ReadAsStringAsync();
        var card = JsonSerializer.Deserialize<JsonElement>(content);

        var origins = card.GetProperty("rows").EnumerateArray()
            .Select(r => r.GetProperty("origin").GetString())
            .OrderBy(o => o)
            .ToArray();

        Assert.Equal(new[] { "360", "440", "960" }, origins);
    }

    [Fact]
    public async Task GetRateCard_LtlLowCustomer_Returns200WithOneM()
    {
        // 10002: avg weight ~3,000 lbs (< 5,000) → LTL Low → M = 1.00
        var response = await _client.GetAsync("/api/customers/10002/rate-card");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var card = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(card.TryGetProperty("rows", out var rows), "Expected 'rows' field");
        foreach (var row in rows.EnumerateArray())
        {
            Assert.True(row.TryGetProperty("m", out var m), "Expected 'm' field");
            Assert.Equal(1.00, m.GetDouble(), precision: 5);
        }
    }

    [Fact]
    public async Task GetRateCard_CustomerWithNoHistory_Returns404()
    {
        // 10006: customer exists but TotalLoadCount = 0 → rate card is null → 404
        var response = await _client.GetAsync("/api/customers/10006/rate-card");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetRateCard_UnknownCustomer_Returns404()
    {
        var response = await _client.GetAsync("/api/customers/99999/rate-card");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // ── POST /api/rate-card/recalculate ──────────────────────────────────────

    [Fact]
    public async Task RecalculateRateCard_OverrideLtlWeight_Returns200WithOneM()
    {
        // overrideWeight = 3,000 lbs (< 5,000) → M = 1.00
        var request = new { customerNumber = "10001", overrideWeightLbs = 3000.0 };
        var response = await _client.PostAsJsonAsync("/api/rate-card/recalculate", request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var result = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(result.TryGetProperty("rows", out var rows), "Expected 'rows' field");
        foreach (var row in rows.EnumerateArray())
        {
            Assert.True(row.TryGetProperty("m", out var m), "Expected 'm' field");
            Assert.Equal(1.00, m.GetDouble(), precision: 5);
        }
    }

    [Fact]
    public async Task RecalculateRateCard_OverrideFtlWeight_Returns200WithZeroM()
    {
        // overrideWeight = 42,000 lbs (≥ 38,500) → M = 0.00
        var request = new { customerNumber = "10001", overrideWeightLbs = 42000.0 };
        var response = await _client.PostAsJsonAsync("/api/rate-card/recalculate", request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        var result = JsonSerializer.Deserialize<JsonElement>(content);

        Assert.True(result.TryGetProperty("rows", out var rows), "Expected 'rows' field");
        foreach (var row in rows.EnumerateArray())
        {
            Assert.True(row.TryGetProperty("m", out var m), "Expected 'm' field");
            Assert.Equal(0.00, m.GetDouble(), precision: 5);
        }
    }

    [Fact]
    public async Task RecalculateRateCard_NegativeWeight_Returns400()
    {
        var request = new { customerNumber = "10001", overrideWeightLbs = -1.0 };
        var response = await _client.PostAsJsonAsync("/api/rate-card/recalculate", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task RecalculateRateCard_UnknownCustomer_Returns404()
    {
        var request = new { customerNumber = "99999", overrideWeightLbs = 10000.0 };
        var response = await _client.PostAsJsonAsync("/api/rate-card/recalculate", request);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
