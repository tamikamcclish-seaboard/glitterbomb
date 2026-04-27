using FreightRateAnalysis.Models;
namespace FreightRateAnalysis.DataAccess.Interfaces;
public interface ILaneRepository {
    Task<IEnumerable<LaneHistory>> GetByOriginAsync(string origin, DateTime since);
}
