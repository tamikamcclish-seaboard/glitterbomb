using System.Net;
using System.Text;
using System.Text.Json;

namespace WorkCockpit.Tests;

[Collection("Integration")]
public class TransitionIntegrationTests
{
    private readonly HttpClient _client;

    public TransitionIntegrationTests(TestWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    // ── Valid transitions from New ────────────────────────────────────────

    [Theory]
    [InlineData("Active")]
    [InlineData("Cancelled")]
    public async Task Transition_FromNew_ValidTargets_Returns200(string toStatus)
    {
        var id = await CreateItemAsync();
        var response = await TransitionAsync(id, toStatus);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    // ── Invalid transitions return 400 ────────────────────────────────────

    [Theory]
    [InlineData("Waiting")]     // New cannot go to Waiting
    [InlineData("On Hold")]     // New cannot go to On Hold
    [InlineData("Blocked")]     // New cannot go to Blocked
    [InlineData("New")]         // Self-transition
    public async Task Transition_Invalid_Returns400(string toStatus)
    {
        var id = await CreateItemAsync();
        var response = await TransitionAsync(id, toStatus);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // ── On Hold requires hold reason ─────────────────────────────────────

    [Fact]
    public async Task Transition_OnHold_NoReason_Returns400()
    {
        var id = await CreateItemAsync();
        await TransitionAsync(id, "Active");     // New → Active first

        var response = await TransitionAsync(id, "On Hold");
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Transition_OnHold_Reason9Chars_Returns400()
    {
        var id = await CreateItemAsync();
        await TransitionAsync(id, "Active");

        var response = await TransitionAsync(id, "On Hold", holdReason: "123456789"); // 9 chars
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Transition_OnHold_Reason10Chars_Returns200()
    {
        var id = await CreateItemAsync();
        await TransitionAsync(id, "Active");

        var response = await TransitionAsync(id, "On Hold", holdReason: "1234567890"); // exactly 10
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Transition_OnHold_HoldCycleCountIncrements()
    {
        var id = await CreateItemAsync();
        await TransitionAsync(id, "Active");
        await TransitionAsync(id, "On Hold", holdReason: "Valid hold reason here");

        var detail = await GetItemAsync(id);
        var doc = JsonDocument.Parse(await detail.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal(1, doc.GetProperty("holdCycleCount").GetInt32());
    }

    // ── Active → Completed valid ──────────────────────────────────────────

    [Fact]
    public async Task Transition_ActiveToCompleted_Returns200()
    {
        var id = await CreateItemAsync();
        await TransitionAsync(id, "Active");
        var response = await TransitionAsync(id, "Completed");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    // ── Terminal state cannot transition ─────────────────────────────────

    [Fact]
    public async Task Transition_FromCompleted_Returns400()
    {
        var id = await CreateItemAsync();
        await TransitionAsync(id, "Active");
        await TransitionAsync(id, "Completed");

        var response = await TransitionAsync(id, "Active");
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // ── FR-22: Update log immutability — PUT on update log → 405 ─────────

    [Fact]
    public async Task UpdateLog_Put_Returns405()
    {
        var itemId = Guid.NewGuid();
        var entryId = Guid.NewGuid();
        var req = TestHelpers.AuthRequest(HttpMethod.Put,
            $"/api/work-items/{itemId}/updates/{entryId}");
        req.Content = new StringContent("{}", Encoding.UTF8, "application/json");
        var response = await _client.SendAsync(req);
        Assert.Equal(HttpStatusCode.MethodNotAllowed, response.StatusCode);
    }

    [Fact]
    public async Task UpdateLog_Delete_Returns405()
    {
        var itemId = Guid.NewGuid();
        var entryId = Guid.NewGuid();
        var req = TestHelpers.AuthRequest(HttpMethod.Delete,
            $"/api/work-items/{itemId}/updates/{entryId}");
        var response = await _client.SendAsync(req);
        Assert.Equal(HttpStatusCode.MethodNotAllowed, response.StatusCode);
    }

    // ── Log update text validation ────────────────────────────────────────

    [Fact]
    public async Task LogUpdate_TooShort_Returns400()
    {
        var id = await CreateItemAsync();
        await TransitionAsync(id, "Active");

        var req = TestHelpers.AuthRequest(HttpMethod.Post, $"/api/work-items/{id}/updates");
        req.Content = JsonContent(new { entryText = "Too short" }); // 9 chars
        var response = await _client.SendAsync(req);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task LogUpdate_ValidText_Returns201()
    {
        var id = await CreateItemAsync();
        await TransitionAsync(id, "Active");

        var req = TestHelpers.AuthRequest(HttpMethod.Post, $"/api/work-items/{id}/updates");
        req.Content = JsonContent(new { entryText = "This is a valid update text." });
        var response = await _client.SendAsync(req);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    // ── Helpers ───────────────────────────────────────────────────────────

    private async Task<Guid> CreateItemAsync(string title = "Transition Test Item", string priority = "Medium")
    {
        var req = TestHelpers.AuthRequest(HttpMethod.Post, "/api/work-items");
        req.Content = JsonContent(new { title, priority });
        var response = await _client.SendAsync(req);
        response.EnsureSuccessStatusCode();
        var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        return Guid.Parse(doc.GetProperty("id").GetString()!);
    }

    private async Task<HttpResponseMessage> TransitionAsync(
        Guid id, string toStatus, string? holdReason = null)
    {
        var req = TestHelpers.AuthRequest(HttpMethod.Post, $"/api/work-items/{id}/transitions");
        req.Content = JsonContent(new { toStatus, holdReason });
        return await _client.SendAsync(req);
    }

    private async Task<HttpResponseMessage> GetItemAsync(Guid id)
    {
        var req = TestHelpers.AuthRequest(HttpMethod.Get, $"/api/work-items/{id}");
        return await _client.SendAsync(req);
    }

    private static StringContent JsonContent(object body)
        => new(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json");
}
