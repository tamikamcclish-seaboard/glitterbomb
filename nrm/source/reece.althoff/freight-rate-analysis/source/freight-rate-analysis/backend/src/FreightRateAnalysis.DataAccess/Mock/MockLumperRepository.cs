using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;

namespace FreightRateAnalysis.DataAccess.Mock;

/// <summary>
/// Phase 1 in-memory lumper customer repository.
/// Static backing store retains admin changes (add/remove) across requests
/// for the lifetime of the server process (Phase 1 PoC — single-server).
/// </summary>
public class MockLumperRepository : ILumperRepository
{
    // Static store — mutations survive request boundaries within the same process
    private static readonly List<LumperCustomer> _store =
        new(SeedData.LumperCustomers);

    public Task<IEnumerable<LumperCustomer>> GetAllAsync() =>
        Task.FromResult<IEnumerable<LumperCustomer>>(new List<LumperCustomer>(_store));

    public Task AddAsync(LumperCustomer customer)
    {
        _store.Add(customer);
        return Task.CompletedTask;
    }

    public Task RemoveAsync(string customerNumber)
    {
        _store.RemoveAll(c => c.CustomerNumber == customerNumber);
        return Task.CompletedTask;
    }

    public Task<bool> ExistsAsync(string customerNumber) =>
        Task.FromResult(_store.Any(c => c.CustomerNumber == customerNumber));
}
