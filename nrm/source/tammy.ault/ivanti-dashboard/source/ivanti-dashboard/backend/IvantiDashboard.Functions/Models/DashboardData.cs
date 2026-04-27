namespace IvantiDashboard.Functions.Models;

using System.Text.Json.Serialization;

public class DashboardData
{
    [JsonPropertyName("incidents")]
    public IReadOnlyList<Incident> Incidents { get; set; } = [];

    [JsonPropertyName("problems")]
    public IReadOnlyList<Problem> Problems { get; set; } = [];

    [JsonPropertyName("lastRefresh")]
    public DateTimeOffset LastRefresh { get; set; }
}
