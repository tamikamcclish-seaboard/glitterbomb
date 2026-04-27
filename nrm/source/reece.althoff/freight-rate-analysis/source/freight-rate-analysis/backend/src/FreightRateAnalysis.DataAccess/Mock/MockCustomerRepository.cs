using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.Models;

namespace FreightRateAnalysis.DataAccess.Mock;

/// <summary>
/// Phase 1 in-memory customer repository.
/// Uses the flat LaneHistory list filtered by per-customer LoadId mapping in SeedData.
/// </summary>
public class MockCustomerRepository : ICustomerRepository
{
    public Task<Customer?> GetByNumberAsync(string customerNumber)
    {
        var customer = SeedData.Customers
            .FirstOrDefault(c => c.CustomerNumber == customerNumber);
        return Task.FromResult(customer);
    }

    public Task<IEnumerable<LaneHistory>> GetLaneHistoryAsync(string customerNumber)
    {
        if (!SeedData.CustomerLaneLoadIds.TryGetValue(customerNumber, out var loadIds))
            return Task.FromResult(Enumerable.Empty<LaneHistory>());

        var loads = SeedData.LaneHistory
            .Where(l => loadIds.Contains(l.LoadId));

        return Task.FromResult(loads);
    }

    public Task<IEnumerable<AccessorialCharge>> GetAccessorialChargesAsync(string customerNumber)
    {
        var charges = SeedData.AccessorialCharges
            .Where(c => c.CustomerNumber == customerNumber);

        return Task.FromResult(charges);
    }

    public async Task<CustomerHistorySummary?> GetHistorySummaryAsync(string customerNumber)
    {
        var customer = SeedData.Customers.FirstOrDefault(c => c.CustomerNumber == customerNumber);
        if (customer == null) return null;

        var loads = (await GetLaneHistoryAsync(customerNumber)).ToList();
        var charges = (await GetAccessorialChargesAsync(customerNumber)).ToList();

        var avgWeight = loads.Count > 0 ? loads.Average(l => l.Weight) : 0.0;
        var totalCharges = charges.Sum(c => c.Amount);

        return new CustomerHistorySummary(
            customerNumber,
            customer.CustomerName,
            avgWeight,
            loads.Count,
            totalCharges);
    }

    public async Task<IEnumerable<WeightHistoryWindow>> GetWeightHistoryAsync(string customerNumber)
    {
        var loads = (await GetLaneHistoryAsync(customerNumber)).ToList();

        var intervals = new[] { 13 * 7, 26 * 7, 39 * 7, 52 * 7 }; // days per window
        var result = new List<WeightHistoryWindow>();

        foreach (var daysBack in intervals)
        {
            var cutoff = DateTime.UtcNow.AddDays(-daysBack);
            var window = loads.Where(l => l.ShipDate >= cutoff).ToList();

            result.Add(new WeightHistoryWindow(
                daysBack,
                window.Count > 0 ? window.Average(l => l.Weight) : 0.0,
                window.Count > 0 ? window.Min(l => l.Weight) : 0.0,
                window.Count > 0 ? window.Max(l => l.Weight) : 0.0,
                window.Count));
        }

        return result;
    }

    public async Task<IEnumerable<ShipmentRecord>> GetShipmentHistoryAsync(string customerNumber)
    {
        var loads = await GetLaneHistoryAsync(customerNumber);
        return loads.Select(l => new ShipmentRecord(
            l.LoadId,
            DateOnly.FromDateTime(l.ShipDate),
            l.Origin,
            l.Weight,
            l.Weight > 0 ? (l.LinehaulCost / l.Weight) * 100.0 : 0.0));
    }
}
