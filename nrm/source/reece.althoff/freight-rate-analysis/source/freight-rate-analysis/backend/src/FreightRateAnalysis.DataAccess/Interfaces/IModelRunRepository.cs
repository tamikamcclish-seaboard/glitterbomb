using FreightRateAnalysis.Models;
namespace FreightRateAnalysis.DataAccess.Interfaces;
public interface IModelRunRepository {
    Task<string> CreateRunAsync(ModelRunHistory run);
    Task UpdateRunAsync(ModelRunHistory run);
    Task<IEnumerable<ModelRunHistory>> GetHistoryAsync(int limit = 50);
    Task<ModelRunHistory?> GetByIdAsync(string runId);
    Task<IEnumerable<ModelRunResult>> GetResultsAsync(string runId);
    Task SaveResultsAsync(IEnumerable<ModelRunResult> results);
}
