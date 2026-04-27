namespace IvantiDashboard.Functions.Models;

using System.Text.Json.Serialization;

public class RefreshStatus
{
    [JsonPropertyName("lastRefresh")]
    public DateTimeOffset LastRefresh { get; set; }

    [JsonPropertyName("status")]
    public string Status { get; set; } = string.Empty;

    [JsonPropertyName("nextScheduled")]
    public string NextScheduled { get; set; } = string.Empty;
}
