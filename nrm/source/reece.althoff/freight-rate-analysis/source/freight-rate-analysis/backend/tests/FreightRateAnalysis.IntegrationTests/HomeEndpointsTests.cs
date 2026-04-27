using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace FreightRateAnalysis.IntegrationTests;

public class HomeEndpointsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public HomeEndpointsTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    // ── /api/home/tl-rate-history ────────────────────────────────────────────

    [Fact]
    public async Task GetTlRateHistory_Returns200()
    {
        var response = await _client.GetAsync("/api/home/tl-rate-history");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetTlRateHistory_ReturnsNonEmptyArrayWithPeriodAndAvgRate()
    {
        var response = await _client.GetAsync("/api/home/tl-rate-history");
        response.EnsureSuccessStatusCode();

        var content = await response.Content.ReadAsStringAsync();
        var items = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(items);
        Assert.NotEmpty(items);

        foreach (var item in items)
        {
            Assert.True(item.TryGetProperty("period", out var period), "Expected 'period' field");
            Assert.Equal(JsonValueKind.String, period.ValueKind);
            Assert.False(string.IsNullOrWhiteSpace(period.GetString()));

            Assert.True(item.TryGetProperty("avgRate", out var avgRate), "Expected 'avgRate' field");
            Assert.Equal(JsonValueKind.Number, avgRate.ValueKind);
        }
    }

    // ── /api/diesel-prices ───────────────────────────────────────────────────

    [Fact]
    public async Task GetDieselPrices_Returns200()
    {
        var response = await _client.GetAsync("/api/diesel-prices");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetDieselPrices_ReturnsNonEmptyArrayWithPeriodAndValue()
    {
        var response = await _client.GetAsync("/api/diesel-prices");
        response.EnsureSuccessStatusCode();

        var content = await response.Content.ReadAsStringAsync();
        var items = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(items);
        Assert.NotEmpty(items);

        foreach (var item in items)
        {
            Assert.True(item.TryGetProperty("period", out var period), "Expected 'period' field");
            Assert.Equal(JsonValueKind.String, period.ValueKind);
            Assert.False(string.IsNullOrWhiteSpace(period.GetString()));

            Assert.True(item.TryGetProperty("value", out var value), "Expected 'value' field");
            Assert.Equal(JsonValueKind.Number, value.ValueKind);
        }
    }

    [Fact]
    public async Task GetDieselPrices_ReturnsExactly52Items()
    {
        var response = await _client.GetAsync("/api/diesel-prices");
        response.EnsureSuccessStatusCode();

        var content = await response.Content.ReadAsStringAsync();
        var items = JsonSerializer.Deserialize<JsonElement[]>(content);

        Assert.NotNull(items);
        Assert.Equal(52, items.Length);
    }
}
