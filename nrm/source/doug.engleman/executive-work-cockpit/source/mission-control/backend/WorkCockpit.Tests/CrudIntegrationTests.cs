using System.Net;
using System.Text;
using System.Text.Json;

namespace WorkCockpit.Tests;

[Collection("Integration")]
public class CrudIntegrationTests
{
    private readonly HttpClient _client;
    private static readonly JsonSerializerOptions JsonOpts = new(JsonSerializerDefaults.Web);

    public CrudIntegrationTests(TestWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    // ── POST /api/work-items → 201 ────────────────────────────────────────

    [Fact]
    public async Task Create_ValidItem_Returns201WithId()
    {
        var req = TestHelpers.AuthRequest(HttpMethod.Post, "/api/work-items");
        req.Content = JsonContent(new
        {
            title = "Test Work Item",
            priority = "High",
        });

        var response = await _client.SendAsync(req);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        var doc = JsonDocument.Parse(body).RootElement;
        Assert.True(doc.TryGetProperty("id", out var idProp));
        Assert.False(string.IsNullOrWhiteSpace(idProp.GetString()));
    }

    [Fact]
    public async Task Create_ValidItem_Status_IsNew()
    {
        var req = TestHelpers.AuthRequest(HttpMethod.Post, "/api/work-items");
        req.Content = JsonContent(new { title = "My Item", priority = "Medium" });

        var response = await _client.SendAsync(req);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal("New", doc.GetProperty("status").GetString());
    }

    [Fact]
    public async Task Create_WithoutTitle_Returns400()
    {
        var req = TestHelpers.AuthRequest(HttpMethod.Post, "/api/work-items");
        req.Content = JsonContent(new { priority = "High" });

        var response = await _client.SendAsync(req);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // ── GET /api/work-items/:id → 200 ─────────────────────────────────────

    [Fact]
    public async Task GetById_ExistingItem_Returns200WithFields()
    {
        var id = await CreateItemAsync("Detail Test", "Low");

        var req = TestHelpers.AuthRequest(HttpMethod.Get, $"/api/work-items/{id}");
        var response = await _client.SendAsync(req);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal("Detail Test", doc.GetProperty("title").GetString());
        Assert.Equal("Low", doc.GetProperty("priority").GetString());
    }

    [Fact]
    public async Task GetById_NotFound_Returns404()
    {
        var req = TestHelpers.AuthRequest(HttpMethod.Get, $"/api/work-items/{Guid.NewGuid()}");
        var response = await _client.SendAsync(req);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // ── PUT /api/work-items/:id → 200 with field edit log entry ──────────

    [Fact]
    public async Task Update_ChangeTitle_Returns200AndLogsEdit()
    {
        var id = await CreateItemAsync("Original Title", "Medium");

        var req = TestHelpers.AuthRequest(HttpMethod.Put, $"/api/work-items/{id}");
        req.Content = JsonContent(new { title = "Updated Title" });
        var response = await _client.SendAsync(req);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal("Updated Title", doc.GetProperty("title").GetString());

        // Verify log entry was created
        var log = doc.GetProperty("updateLog").EnumerateArray().ToList();
        Assert.Contains(log, e =>
            e.GetProperty("entryType").GetString() == "FieldEdit" &&
            e.GetProperty("entryText").GetString()!.Contains("Updated Title"));
    }

    // ── DELETE /api/work-items/:id → 204, excluded from list ─────────────

    [Fact]
    public async Task SoftDelete_Returns204()
    {
        var id = await CreateItemAsync("To Delete", "Low");
        var req = TestHelpers.AuthRequest(HttpMethod.Delete, $"/api/work-items/{id}");
        var response = await _client.SendAsync(req);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task SoftDelete_ItemExcludedFromList()
    {
        var id = await CreateItemAsync("Soft Delete Me", "Low");

        var delReq = TestHelpers.AuthRequest(HttpMethod.Delete, $"/api/work-items/{id}");
        await _client.SendAsync(delReq);

        var listReq = TestHelpers.AuthRequest(HttpMethod.Get, "/api/work-items");
        var listResponse = await _client.SendAsync(listReq);
        var body = await listResponse.Content.ReadAsStringAsync();
        Assert.DoesNotContain(id.ToString(), body);
    }

    // ── DELETE by Delegate → 403 ──────────────────────────────────────────

    [Fact]
    public async Task Delete_ByDelegate_Returns403()
    {
        var id = await CreateItemAsync("Delegate Cannot Delete", "Medium");

        var req = TestHelpers.AuthRequest(HttpMethod.Delete, $"/api/work-items/{id}",
            userId: "delegate1", email: "delegate@co.com", roles: ["Delegate"]);
        var response = await _client.SendAsync(req);
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    // ── Helpers ───────────────────────────────────────────────────────────

    private async Task<Guid> CreateItemAsync(string title, string priority)
    {
        var req = TestHelpers.AuthRequest(HttpMethod.Post, "/api/work-items");
        req.Content = JsonContent(new { title, priority });
        var response = await _client.SendAsync(req);
        response.EnsureSuccessStatusCode();
        var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        return Guid.Parse(doc.GetProperty("id").GetString()!);
    }

    private static StringContent JsonContent(object body)
        => new(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json");
}
