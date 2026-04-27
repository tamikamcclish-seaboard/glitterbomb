namespace IvantiDashboard.Functions.Models;

using System.Text.Json.Serialization;

public class IvantiApiResponse<T>
{
    [JsonPropertyName("value")]
    public IReadOnlyList<T> Value { get; set; } = [];

    [JsonPropertyName("@odata.nextLink")]
    public string? NextLink { get; set; }
}
