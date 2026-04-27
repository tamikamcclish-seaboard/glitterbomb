using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;

namespace FreightRateAnalysis.DataAccess.Mock;

/// <summary>
/// Phase 1 in-memory model run repository.
/// Static backing stores retain run history and results across requests
/// for the lifetime of the server process (Phase 1 PoC — single-server).
/// </summary>
public class MockModelRunRepository : IModelRunRepository
{
    // Static stores — mutations survive request boundaries within the same process
    private static readonly List<ModelRunHistory> _runs =
        new(SeedData.ModelRunHistory);

    private static readonly List<ModelRunResult> _results =
        new(SeedData.ModelRunResults);

    public Task<string> CreateRunAsync(ModelRunHistory run)
    {
        _runs.Add(run);
        return Task.FromResult(run.RunId);
    }

    public Task UpdateRunAsync(ModelRunHistory run)
    {
        var idx = _runs.FindIndex(r => r.RunId == run.RunId);
        if (idx >= 0)
            _runs[idx] = run;

        return Task.CompletedTask;
    }

    public Task<IEnumerable<ModelRunHistory>> GetHistoryAsync(int limit = 50)
    {
        var history = _runs
            .OrderByDescending(r => r.StartedAt)
            .Take(limit)
            .ToList();

        return Task.FromResult<IEnumerable<ModelRunHistory>>(history);
    }

    public Task<ModelRunHistory?> GetByIdAsync(string runId)
    {
        var run = _runs.FirstOrDefault(r => r.RunId == runId);
        return Task.FromResult(run);
    }

    public Task<IEnumerable<ModelRunResult>> GetResultsAsync(string runId)
    {
        var results = _results
            .Where(r => r.RunId == runId)
            .ToList();

        return Task.FromResult<IEnumerable<ModelRunResult>>(results);
    }

    public Task SaveResultsAsync(IEnumerable<ModelRunResult> results)
    {
        _results.AddRange(results);
        return Task.CompletedTask;
    }
}
