using FreightRateAnalysis.Models;
namespace FreightRateAnalysis.DataAccess.Interfaces;
public interface IModelSettingsRepository {
    Task<IEnumerable<ModelSetting>> GetAllAsync();
    Task UpsertAsync(ModelSetting setting);
    Task<ModelSettings?> GetTypedSettingsAsync();
    Task SaveAsync(ModelSettings settings);
}
