namespace IvantiDashboard.Functions.Tests.Services;

using System.Net;
using System.Text.Json;
using IvantiDashboard.Functions.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Moq;

public class IvantiApiClientTests : IDisposable
{
    private const string TestApiKey = "test-api-key-12345";

    private readonly MockHttpMessageHandler _handler;
    private readonly HttpClient _httpClient;
    private readonly IvantiApiClient _sut;

    public IvantiApiClientTests()
    {
        _handler = new MockHttpMessageHandler();
        _httpClient = new HttpClient(_handler)
        {
            BaseAddress = new Uri("https://ivanti-test.example.com/"),
        };
        var credentialService = CreateTestCredentialService();
        _sut = new IvantiApiClient(_httpClient, credentialService);
    }

    public void Dispose()
    {
        _httpClient.Dispose();
        _handler.Dispose();
    }

    #region URL Verification

    [Fact]
    public async Task GetSev1IncidentsAsync_SendsCorrectODataFilterUrl()
    {
        // Arrange
        _handler.EnqueueResponse(HttpStatusCode.OK, LoadFixture("incidents-response.json"));

        // Act
        await _sut.GetSev1IncidentsAsync();

        // Assert
        var requestUrl = _handler.CapturedRequests[0].RequestUri!.ToString();
        Assert.Contains("api/odata/businessobject/incidents", requestUrl);
        Assert.Contains("$filter=Priority eq '1'", requestUrl);
        Assert.Contains("$orderby=LastModDateTime desc", requestUrl);
    }

    [Fact]
    public async Task GetProblemsAsync_SendsCorrectUrl()
    {
        // Arrange
        _handler.EnqueueResponse(HttpStatusCode.OK, LoadFixture("problems-response.json"));

        // Act
        await _sut.GetProblemsAsync();

        // Assert
        var requestUrl = _handler.CapturedRequests[0].RequestUri!.ToString();
        Assert.Contains("api/odata/businessobject/problems", requestUrl);
        Assert.Contains("$orderby=LastModDateTime desc", requestUrl);
    }

    #endregion

    #region DTO Mapping

    [Fact]
    public async Task GetSev1IncidentsAsync_MapsResponseToIncidentDtos()
    {
        // Arrange
        _handler.EnqueueResponse(HttpStatusCode.OK, LoadFixture("incidents-response.json"));

        // Act
        var incidents = await _sut.GetSev1IncidentsAsync();

        // Assert — 3 incidents from fixture
        Assert.Equal(3, incidents.Count);

        // First incident: RecId "10001" gets INC- prefix added
        Assert.Equal("INC-10001", incidents[0].TicketId);
        Assert.Equal("Server outage in datacenter A", incidents[0].Title);
        Assert.Equal("Multiple servers unresponsive after power fluctuation", incidents[0].Description);
        Assert.Equal("Active", incidents[0].Status);
        Assert.Equal("John Smith", incidents[0].Owner);
        Assert.Equal("1", incidents[0].Priority);
        Assert.Equal(DateTimeOffset.Parse("2026-04-10T08:30:00Z"), incidents[0].CreatedDate);
        Assert.Equal(DateTimeOffset.Parse("2026-04-15T14:22:00Z"), incidents[0].LastUpdated);

        // Second incident: RecId "10002" gets INC- prefix added
        Assert.Equal("INC-10002", incidents[1].TicketId);
        Assert.Equal("Email service degradation", incidents[1].Title);

        // Third incident: RecId "INC-10003" already has prefix — should not double-prefix
        Assert.Equal("INC-10003", incidents[2].TicketId);
        Assert.Equal("VPN connectivity loss", incidents[2].Title);
    }

    [Fact]
    public async Task GetProblemsAsync_MapsResponseToProblemDtos()
    {
        // Arrange
        _handler.EnqueueResponse(HttpStatusCode.OK, LoadFixture("problems-response.json"));

        // Act
        var problems = await _sut.GetProblemsAsync();

        // Assert — 2 problems from fixture
        Assert.Equal(2, problems.Count);

        // First problem: RecId "5001" gets PRB- prefix added
        Assert.Equal("PRB-5001", problems[0].TicketId);
        Assert.Equal("Recurring network latency in Building B", problems[0].Title);
        Assert.Equal("Periodic network slowdowns affecting second floor switches", problems[0].Description);
        Assert.Equal("Open", problems[0].Status);
        Assert.Equal("Jane Doe", problems[0].Owner);
        Assert.Equal(DateTimeOffset.Parse("2026-03-20T10:00:00Z"), problems[0].CreatedDate);
        Assert.Equal(DateTimeOffset.Parse("2026-04-12T09:15:00Z"), problems[0].LastUpdated);

        // Second problem: RecId "PRB-5002" already has prefix — should not double-prefix
        Assert.Equal("PRB-5002", problems[1].TicketId);
        Assert.Equal("Print spooler crashes on terminal servers", problems[1].Title);
    }

    #endregion

    #region HTTP Error Handling

    [Fact]
    public async Task GetSev1IncidentsAsync_WhenHttp401_ThrowsAuthenticationException()
    {
        // Arrange
        _handler.EnqueueResponse(HttpStatusCode.Unauthorized, "{}");

        // Act & Assert
        var ex = await Assert.ThrowsAsync<HttpRequestException>(() => _sut.GetSev1IncidentsAsync());
        Assert.Contains("authentication failed", ex.Message, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("401", ex.Message);
    }

    [Fact]
    public async Task GetSev1IncidentsAsync_WhenHttp403_ThrowsAuthenticationException()
    {
        // Arrange
        _handler.EnqueueResponse(HttpStatusCode.Forbidden, "{}");

        // Act & Assert
        var ex = await Assert.ThrowsAsync<HttpRequestException>(() => _sut.GetSev1IncidentsAsync());
        Assert.Contains("authentication failed", ex.Message, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("403", ex.Message);
    }

    [Fact]
    public async Task GetSev1IncidentsAsync_WhenHttp500_ThrowsHttpRequestException()
    {
        // Arrange
        _handler.EnqueueResponse(HttpStatusCode.InternalServerError, "{}");

        // Act & Assert
        await Assert.ThrowsAsync<HttpRequestException>(() => _sut.GetSev1IncidentsAsync());
    }

    #endregion

    #region Edge Cases

    [Fact]
    public async Task GetSev1IncidentsAsync_EmptyResultSet_ReturnsEmptyListNotNull()
    {
        // Arrange
        _handler.EnqueueResponse(HttpStatusCode.OK, LoadFixture("empty-response.json"));

        // Act
        var incidents = await _sut.GetSev1IncidentsAsync();

        // Assert
        Assert.NotNull(incidents);
        Assert.Empty(incidents);
    }

    [Fact]
    public async Task GetSev1IncidentsAsync_MalformedJson_ThrowsJsonException()
    {
        // Arrange
        _handler.EnqueueResponse(HttpStatusCode.OK, "this is not valid json");

        // Act & Assert
        await Assert.ThrowsAsync<JsonException>(() => _sut.GetSev1IncidentsAsync());
    }

    #endregion

    #region Pagination

    [Fact]
    public async Task GetSev1IncidentsAsync_FollowsPagination_AggregatesResults()
    {
        // Arrange — page 1 has nextLink, page 2 is final
        _handler.EnqueueResponse(HttpStatusCode.OK, LoadFixture("paginated-response-page1.json"));
        _handler.EnqueueResponse(HttpStatusCode.OK, LoadFixture("paginated-response-page2.json"));

        // Act
        var incidents = await _sut.GetSev1IncidentsAsync();

        // Assert — 1 incident per page, 2 total
        Assert.Equal(2, incidents.Count);
        Assert.Equal("INC-20001", incidents[0].TicketId);
        Assert.Equal("INC-20002", incidents[1].TicketId);

        // Verify two HTTP requests were made (one per page)
        Assert.Equal(2, _handler.CapturedRequests.Count);
    }

    [Fact]
    public async Task GetSev1IncidentsAsync_PaginationStopsAtMaxPages()
    {
        // Arrange — enqueue 10 pages, each with a nextLink pointing to the next
        for (var i = 0; i < 10; i++)
        {
            var page = new Dictionary<string, object>
            {
                ["value"] = new[]
                {
                    new Dictionary<string, object>
                    {
                        ["RecId"] = $"{30000 + i}",
                        ["Subject"] = $"Page {i + 1} incident",
                        ["Symptom"] = string.Empty,
                        ["Status"] = "Active",
                        ["Owner"] = "Test",
                        ["Priority"] = "1",
                        ["CreatedDateTime"] = "2026-04-01T00:00:00Z",
                        ["LastModDateTime"] = "2026-04-01T00:00:00Z",
                    },
                },
                ["@odata.nextLink"] = $"api/odata/next?page={i + 2}",
            };
            _handler.EnqueueResponse(HttpStatusCode.OK, JsonSerializer.Serialize(page));
        }

        // Enqueue an 11th page that should never be reached
        var extraPage = new Dictionary<string, object>
        {
            ["value"] = new[]
            {
                new Dictionary<string, object>
                {
                    ["RecId"] = "99999",
                    ["Subject"] = "Should not be fetched",
                    ["Symptom"] = string.Empty,
                    ["Status"] = "Active",
                    ["Owner"] = "Test",
                    ["Priority"] = "1",
                    ["CreatedDateTime"] = "2026-04-01T00:00:00Z",
                    ["LastModDateTime"] = "2026-04-01T00:00:00Z",
                },
            },
        };
        _handler.EnqueueResponse(HttpStatusCode.OK, JsonSerializer.Serialize(extraPage));

        // Act
        var incidents = await _sut.GetSev1IncidentsAsync();

        // Assert — exactly 10 pages fetched, 10 items returned
        Assert.Equal(10, incidents.Count);
        Assert.Equal(10, _handler.CapturedRequests.Count);

        // The 11th-page item (RecId 99999) was not fetched
        Assert.DoesNotContain(incidents, i => i.TicketId.Contains("99999"));
    }

    #endregion

    #region Helpers

    private static IvantiCredentialService CreateTestCredentialService()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                { "Ivanti:ApiKey", TestApiKey },
            })
            .Build();

        var logger = new Mock<ILogger<IvantiCredentialService>>();
        return new IvantiCredentialService(config, logger.Object);
    }

    private static string LoadFixture(string fileName) =>
        File.ReadAllText(Path.Combine("TestData", fileName));

    #endregion

    #region MockHttpMessageHandler

    private sealed class MockHttpMessageHandler : HttpMessageHandler
    {
        private readonly Queue<(HttpStatusCode StatusCode, string Content)> _responses = new();

        public List<HttpRequestMessage> CapturedRequests { get; } = [];

        public void EnqueueResponse(HttpStatusCode statusCode, string content)
        {
            _responses.Enqueue((statusCode, content));
        }

        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            CapturedRequests.Add(request);

            if (!_responses.TryDequeue(out var response))
            {
                throw new InvalidOperationException("No more responses queued in MockHttpMessageHandler.");
            }

            return Task.FromResult(new HttpResponseMessage(response.StatusCode)
            {
                Content = new StringContent(response.Content, System.Text.Encoding.UTF8, "application/json"),
            });
        }
    }

    #endregion
}
