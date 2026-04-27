using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Azure.Core;
using Azure.Identity;

namespace UsdaReportManagement.Api.Services;

/// <summary>
/// Live Fabric service that triggers notebook execution via Fabric Job Scheduler REST API.
/// Uses DefaultAzureCredential for authentication (supports Managed Identity in Azure, 
/// and Azure CLI/VS code credentials for local development).
/// </summary>
public class FabricService : IFabricService
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<FabricService> _logger;
    private readonly string _workspaceId;
    private readonly string _notebookId;
    private readonly string _lakehouseId;
    private readonly DefaultAzureCredential _credential;

    private const string FabricScope = "https://api.fabric.microsoft.com/.default";
    private const string StorageScope = "https://storage.azure.com/.default";

    public FabricService(
        HttpClient httpClient,
        ILogger<FabricService> logger,
        string workspaceId,
        string notebookId,
        string lakehouseId)
    {
        _httpClient = httpClient;
        _logger = logger;
        _workspaceId = workspaceId;
        _notebookId = notebookId;
        _lakehouseId = lakehouseId;
        _credential = new DefaultAzureCredential();
    }

    public async Task<string?> TriggerNotebookAsync(
        Guid reportId,
        string slugId,
        string? startDate = null,
        string? endDate = null,
        string? frequency = null,
        CancellationToken ct = default)
    {
        try
        {
            // Generate a unique run ID for this request
            var runId = Guid.NewGuid().ToString();

            // Write parameters to OneLake so the notebook can read them
            await WriteRunRequestToOneLakeAsync(runId, reportId, slugId, startDate, endDate, frequency, ct);

            // Get bearer token for Fabric API
            var tokenRequestContext = new TokenRequestContext([FabricScope]);
            var accessToken = await _credential.GetTokenAsync(tokenRequestContext, ct);

            // Build the Job Scheduler endpoint URL
            var endpoint = $"https://api.fabric.microsoft.com/v1/workspaces/{_workspaceId}/items/{_notebookId}/jobs/instances?jobType=RunNotebook";

            // Build request body with parameters
            // Fabric RunNotebook API uses configuration.parameters with simple string key-value pairs
            var parameters = new Dictionary<string, string>
            {
                ["run_id"] = runId,
                ["report_id"] = reportId.ToString(),
                ["slug_id"] = slugId,
                ["start_date"] = startDate ?? "",
                ["end_date"] = endDate ?? ""
            };

            var requestBody = new
            {
                configuration = new
                {
                    parameters
                }
            };

            var jsonContent = JsonSerializer.Serialize(requestBody);
            using var httpContent = new StringContent(jsonContent, Encoding.UTF8, "application/json");

            using var request = new HttpRequestMessage(HttpMethod.Post, endpoint);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken.Token);
            request.Content = httpContent;

            _logger.LogInformation(
                "Triggering Fabric notebook {NotebookId} in workspace {WorkspaceId} for report {ReportId} with slug {SlugId}",
                _notebookId,
                _workspaceId,
                reportId,
                slugId);

            var response = await _httpClient.SendAsync(request, ct);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync(ct);
                _logger.LogWarning(
                    "Fabric notebook trigger failed with status {StatusCode}: {Error}",
                    response.StatusCode,
                    errorContent);
                return null;
            }

            // Fabric Job Scheduler returns 202 Accepted with Location header containing the job instance URL
            // The run ID can be extracted from Location header or response body (if not empty)

            // Try Location header first (e.g., /workspaces/.../jobs/instances/{runId})
            if (response.Headers.Location is not null)
            {
                var locationPath = response.Headers.Location.ToString();
                var fabricRunId = locationPath.Split('/').LastOrDefault();
                if (!string.IsNullOrEmpty(fabricRunId))
                {
                    _logger.LogInformation(
                        "Fabric notebook triggered successfully. Run ID: {RunId} for report {ReportId}",
                        fabricRunId,
                        reportId);
                    return fabricRunId;
                }
            }

            // Try response body if not empty
            var responseContent = await response.Content.ReadAsStringAsync(ct);
            if (!string.IsNullOrWhiteSpace(responseContent))
            {
                try
                {
                    using var jsonDoc = JsonDocument.Parse(responseContent);
                    if (jsonDoc.RootElement.TryGetProperty("id", out var idElement))
                    {
                        var fabricRunId = idElement.GetString();
                        _logger.LogInformation(
                            "Fabric notebook triggered successfully. Run ID: {RunId} for report {ReportId}",
                            fabricRunId,
                            reportId);
                        return fabricRunId;
                    }
                }
                catch (JsonException)
                {
                    // Body wasn't valid JSON, that's okay for 202 responses
                }
            }

            // 202 with no run ID is still success - the job was accepted
            _logger.LogInformation(
                "Fabric notebook accepted (HTTP 202) for report {ReportId}. No run ID returned.",
                reportId);
            return "ACCEPTED";
        }
        catch (Exception ex)
        {
            // Non-blocking: log warning and return null instead of throwing
            _logger.LogWarning(
                ex,
                "Failed to trigger Fabric notebook for report {ReportId}. The report operation will continue without Fabric integration.",
                reportId);
            return null;
        }
    }

    /// <summary>
    /// Writes run parameters as a JSON file to OneLake so the notebook can read them.
    /// Uses ADLS Gen2 REST API against OneLake endpoint.
    /// </summary>
    private async Task WriteRunRequestToOneLakeAsync(
        string runId,
        Guid reportId,
        string slugId,
        string? startDate,
        string? endDate,
        string? frequency,
        CancellationToken ct)
    {
        var tokenRequestContext = new TokenRequestContext([StorageScope]);
        var accessToken = await _credential.GetTokenAsync(tokenRequestContext, ct);

        var parameters = new
        {
            run_id = runId,
            report_id = reportId.ToString(),
            slug_id = slugId,
            start_date = startDate ?? "",
            end_date = endDate ?? "",
            frequency = frequency ?? "",
            is_for_prior_day = "false",
            day_of_week = "Workdays",
            triggered_at = DateTimeOffset.UtcNow.ToString("o")
        };

        var jsonBytes = JsonSerializer.SerializeToUtf8Bytes(parameters);
        var filePath = $"run_requests/{runId}.json";
        var baseUrl = $"https://onelake.dfs.fabric.microsoft.com/{_workspaceId}/{_lakehouseId}/Files/{filePath}";

        // Step 1: Create empty file
        using var createRequest = new HttpRequestMessage(HttpMethod.Put, $"{baseUrl}?resource=file");
        createRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken.Token);
        var createResponse = await _httpClient.SendAsync(createRequest, ct);
        createResponse.EnsureSuccessStatusCode();

        // Step 2: Append content
        using var appendRequest = new HttpRequestMessage(HttpMethod.Patch, $"{baseUrl}?action=append&position=0");
        appendRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken.Token);
        appendRequest.Content = new ByteArrayContent(jsonBytes);
        appendRequest.Content.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue("application/json");
        var appendResponse = await _httpClient.SendAsync(appendRequest, ct);
        appendResponse.EnsureSuccessStatusCode();

        // Step 3: Flush to commit
        using var flushRequest = new HttpRequestMessage(HttpMethod.Patch, $"{baseUrl}?action=flush&position={jsonBytes.Length}");
        flushRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken.Token);
        var flushResponse = await _httpClient.SendAsync(flushRequest, ct);
        flushResponse.EnsureSuccessStatusCode();

        _logger.LogInformation(
            "Wrote run request {RunId} to OneLake at Files/{FilePath}",
            runId,
            filePath);
    }

    public async Task<string?> GetJobStatusAsync(string runId, CancellationToken ct = default)
    {
        try
        {
            var tokenRequestContext = new TokenRequestContext([FabricScope]);
            var accessToken = await _credential.GetTokenAsync(tokenRequestContext, ct);

            var endpoint = $"https://api.fabric.microsoft.com/v1/workspaces/{_workspaceId}/items/{_notebookId}/jobs/instances/{runId}";

            using var request = new HttpRequestMessage(HttpMethod.Get, endpoint);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken.Token);

            var response = await _httpClient.SendAsync(request, ct);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Failed to get job status for run {RunId}: {StatusCode}", runId, response.StatusCode);
                return null;
            }

            var content = await response.Content.ReadAsStringAsync(ct);
            using var jsonDoc = JsonDocument.Parse(content);

            if (jsonDoc.RootElement.TryGetProperty("status", out var statusElement))
            {
                return statusElement.GetString();
            }

            return null;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Error getting job status for run {RunId}", runId);
            return null;
        }
    }
}
