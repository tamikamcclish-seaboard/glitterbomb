namespace IvantiDashboard.Functions.Services;

using IvantiDashboard.Functions.Models;

public interface IIvantiApiClient
{
    Task<IReadOnlyList<Incident>> GetSev1IncidentsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<Problem>> GetProblemsAsync(CancellationToken ct = default);
}
