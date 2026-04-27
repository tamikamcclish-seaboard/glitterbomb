namespace IvantiDashboard.Functions.Services;

using System.Net;
using System.Text.Json;
using IvantiDashboard.Functions.Models;

public class IvantiApiClient : IIvantiApiClient
{
    private const int MaxPages = 10;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    private readonly HttpClient _httpClient;
    private readonly IvantiCredentialService _credentialService;

    public IvantiApiClient(HttpClient httpClient, IvantiCredentialService credentialService)
    {
        _httpClient = httpClient;
        _credentialService = credentialService;
    }

    public async Task<IReadOnlyList<Incident>> GetSev1IncidentsAsync(CancellationToken ct = default)
    {
        const string url =
            "api/odata/businessobject/incidents?$filter=Priority eq '1'&$orderby=LastModDateTime desc&$select=RecId,Subject,Symptom,Status,Owner,CreatedDateTime,LastModDateTime";

        var elements = await FetchAllPagesAsync(url, ct);

        return elements.Select(e => MapToIncident(e)).ToList().AsReadOnly();
    }

    public async Task<IReadOnlyList<Problem>> GetProblemsAsync(CancellationToken ct = default)
    {
        const string url =
            "api/odata/businessobject/problems?$orderby=LastModDateTime desc&$select=RecId,Subject,Symptom,Status,Owner,CreatedDateTime,LastModDateTime";

        var elements = await FetchAllPagesAsync(url, ct);

        return elements.Select(e => MapToProblem(e)).ToList().AsReadOnly();
    }

    private async Task<List<JsonElement>> FetchAllPagesAsync(string url, CancellationToken ct)
    {
        var results = new List<JsonElement>();
        string? nextLink = url;
        var page = 0;

        while (nextLink is not null && page < MaxPages)
        {
            var apiKey = await _credentialService.GetApiKeyAsync();
            _httpClient.DefaultRequestHeaders.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", apiKey);

            var response = await _httpClient.GetAsync(nextLink, ct);

            if (response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden)
            {
                throw new HttpRequestException(
                    $"Ivanti API authentication failed with status {(int)response.StatusCode} ({response.StatusCode}). " +
                    "Verify the API key in Key Vault is valid and not expired.");
            }

            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync(ct);

            var odata = JsonSerializer.Deserialize<IvantiApiResponse<JsonElement>>(json, JsonOptions)
                ?? throw new JsonException("Failed to deserialize Ivanti OData response. The response body was null or malformed.");

            results.AddRange(odata.Value);

            nextLink = odata.NextLink;
            page++;
        }

        return results;
    }

    private static Incident MapToIncident(JsonElement element)
    {
        var recId = GetStringProperty(element, "RecId");

        return new Incident
        {
            TicketId = recId.StartsWith("INC-", StringComparison.OrdinalIgnoreCase) ? recId : $"INC-{recId}",
            Title = GetStringProperty(element, "Subject"),
            Description = GetStringProperty(element, "Symptom"),
            Status = GetStringProperty(element, "Status"),
            Owner = GetStringProperty(element, "Owner"),
            Priority = GetStringProperty(element, "Priority"),
            CreatedDate = GetDateTimeOffsetProperty(element, "CreatedDateTime"),
            LastUpdated = GetDateTimeOffsetProperty(element, "LastModDateTime"),
        };
    }

    private static Problem MapToProblem(JsonElement element)
    {
        var recId = GetStringProperty(element, "RecId");

        return new Problem
        {
            TicketId = recId.StartsWith("PRB-", StringComparison.OrdinalIgnoreCase) ? recId : $"PRB-{recId}",
            Title = GetStringProperty(element, "Subject"),
            Description = GetStringProperty(element, "Symptom"),
            Status = GetStringProperty(element, "Status"),
            Owner = GetStringProperty(element, "Owner"),
            CreatedDate = GetDateTimeOffsetProperty(element, "CreatedDateTime"),
            LastUpdated = GetDateTimeOffsetProperty(element, "LastModDateTime"),
        };
    }

    private static string GetStringProperty(JsonElement element, string propertyName)
    {
        return element.TryGetProperty(propertyName, out var prop) && prop.ValueKind == JsonValueKind.String
            ? prop.GetString() ?? string.Empty
            : string.Empty;
    }

    private static DateTimeOffset GetDateTimeOffsetProperty(JsonElement element, string propertyName)
    {
        if (element.TryGetProperty(propertyName, out var prop) && prop.ValueKind == JsonValueKind.String)
        {
            var raw = prop.GetString();
            if (raw is not null && DateTimeOffset.TryParse(raw, out var parsed))
            {
                return parsed;
            }
        }

        return DateTimeOffset.MinValue;
    }
}
