using FreightRateAnalysis.DataAccess.Mock;
using FreightRateAnalysis.Models;

namespace FreightRateAnalysis.UnitTests.Repositories;

/// <summary>
/// Unit tests for all 6 MockRepository implementations against
/// the 9 SPEC.md seed scenarios defined in SeedData.
/// Tests exercise the real in-memory implementations directly — no mocking needed.
/// Static backing stores (MockModelSettingsRepository, MockModelRunRepository,
/// MockLumperRepository) accumulate mutations across tests within a single run.
/// Tests are designed to be order-independent: reads use >= thresholds, writes
/// use unique keys/IDs that do not conflict with seed data.
/// </summary>
public class MockRepositoryTests
{
    // ═══════════════════════════════════════════════════════════════════════════
    //  MockCustomerRepository
    // ═══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task GetByNumberAsync_FtlCustomer_ReturnsCustomerWithMatchingNumber()
    {
        // Arrange
        var repo = new MockCustomerRepository();

        // Act
        var result = await repo.GetByNumberAsync("10001");

        // Assert
        Assert.NotNull(result);
        Assert.Equal("10001", result.CustomerNumber);
    }

    [Fact]
    public async Task GetByNumberAsync_NoHistoryCustomer_ReturnsNonNullCustomer()
    {
        // Arrange — 10006 (Fairview Foods LLC) exists but has no shipments
        var repo = new MockCustomerRepository();

        // Act
        var result = await repo.GetByNumberAsync("10006");

        // Assert
        Assert.NotNull(result);
        Assert.Equal("10006", result.CustomerNumber);
    }

    [Fact]
    public async Task GetByNumberAsync_UnknownCustomer_ReturnsNull()
    {
        // Arrange
        var repo = new MockCustomerRepository();

        // Act
        var result = await repo.GetByNumberAsync("UNKNOWN");

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task GetLaneHistoryAsync_FtlCustomer_ReturnsRecords()
    {
        // Arrange — 10001 Acme Pork Company has 4 loads × 3 origins = 12 records
        var repo = new MockCustomerRepository();

        // Act
        var result = (await repo.GetLaneHistoryAsync("10001")).ToList();

        // Assert
        Assert.NotEmpty(result);
    }

    [Fact]
    public async Task GetLaneHistoryAsync_NoHistoryCustomer_ReturnsEmpty()
    {
        // Arrange — 10006 has no entry in CustomerLaneLoadIds → empty
        var repo = new MockCustomerRepository();

        // Act
        var result = (await repo.GetLaneHistoryAsync("10006")).ToList();

        // Assert
        Assert.Empty(result);
    }

    [Fact]
    public async Task GetLaneHistoryAsync_FallbackCustomer_Z3LaneHasFewerThanThreeLoadsPerOrigin()
    {
        // Arrange — 10007 Greenfield Grocery Co. has only 2 loads per origin in Z3→Z3 "500"
        // This falls below MinimumLoadCount=3, triggering the rate service to fall back to Z3→Z2
        var repo = new MockCustomerRepository();

        // Act
        var result = (await repo.GetLaneHistoryAsync("10007")).ToList();

        // Assert — records exist but each Z3→Z3 origin group is below the threshold
        Assert.NotEmpty(result);

        var z3Loads = result.Where(l => l.DestZ3 == "500").ToList();
        Assert.NotEmpty(z3Loads);

        var loadsPerOrigin = z3Loads
            .GroupBy(l => l.Origin)
            .Select(g => g.Count())
            .ToList();

        Assert.All(loadsPerOrigin, count =>
            Assert.True(count < 3, $"Origin has {count} loads — expected < 3 to trigger lane fallback"));
    }

    [Fact]
    public async Task GetAccessorialChargesAsync_AccessorialCustomer_ReturnsDetentionAndUnloadingCharges()
    {
        // Arrange — 10005 Eagle Valley Meats: 8 Detention + 8 Unloading charges
        var repo = new MockCustomerRepository();

        // Act
        var result = (await repo.GetAccessorialChargesAsync("10005")).ToList();

        // Assert
        Assert.NotEmpty(result);
        Assert.Contains(result, c => c.ChargeType == "Detention");
        Assert.Contains(result, c => c.ChargeType == "Unloading");
    }

    [Fact]
    public async Task GetAccessorialChargesAsync_LumShipToCustomer_ReturnsLumCharges()
    {
        // Arrange — 10008 Harbor Distribution Inc.: LUM charges (Ship-To level)
        var repo = new MockCustomerRepository();

        // Act
        var result = (await repo.GetAccessorialChargesAsync("10008")).ToList();

        // Assert
        Assert.NotEmpty(result);
        Assert.Contains(result, c => c.ChargeType == "LUM");
    }

    [Fact]
    public async Task GetAccessorialChargesAsync_FtlCustomer_ReturnsEmpty()
    {
        // Arrange — 10001 is a pure FTL customer with no accessorial charges in seed data
        var repo = new MockCustomerRepository();

        // Act
        var result = (await repo.GetAccessorialChargesAsync("10001")).ToList();

        // Assert
        Assert.Empty(result);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  MockLaneRepository
    // ═══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task GetByOriginAsync_GuymonOrigin_ReturnsRecords()
    {
        // Arrange — origin "360" = Guymon, OK; all seed loads fall within 3-month window
        var repo = new MockLaneRepository();
        var since = DateTime.UtcNow.AddMonths(-3);

        // Act
        var result = (await repo.GetByOriginAsync("360", since)).ToList();

        // Assert
        Assert.NotEmpty(result);
    }

    [Fact]
    public async Task GetByOriginAsync_SaintJosephOrigin_ReturnsRecords()
    {
        // Arrange — origin "960" = Saint Joseph, MO
        var repo = new MockLaneRepository();
        var since = DateTime.UtcNow.AddMonths(-3);

        // Act
        var result = (await repo.GetByOriginAsync("960", since)).ToList();

        // Assert
        Assert.NotEmpty(result);
    }

    [Fact]
    public async Task GetByOriginAsync_SiouxCityOrigin_ReturnsRecords()
    {
        // Arrange — origin "440" = Sioux City, IA
        var repo = new MockLaneRepository();
        var since = DateTime.UtcNow.AddMonths(-3);

        // Act
        var result = (await repo.GetByOriginAsync("440", since)).ToList();

        // Assert
        Assert.NotEmpty(result);
    }

    [Fact]
    public async Task GetByOriginAsync_FutureSinceDate_ReturnsNoRecords()
    {
        // Arrange — all seed loads have ShipDate in the past; tomorrow excludes them all
        var repo = new MockLaneRepository();
        var futureSince = DateTime.UtcNow.AddDays(1);

        // Act
        var result = (await repo.GetByOriginAsync("360", futureSince)).ToList();

        // Assert
        Assert.Empty(result);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  MockAccessorialRepository
    // ═══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task GetByCustomerAsync_AccessorialCustomer_ReturnsDetentionAndUnloadingCharges()
    {
        // Arrange — 10005 has 8 Detention + 8 Unloading spread over ~9 months
        // CustomerDataWindowMonths = 13, so all should be returned
        var repo = new MockAccessorialRepository();
        var since = DateTime.UtcNow.AddMonths(-13);

        // Act
        var result = (await repo.GetByCustomerAsync("10005", since)).ToList();

        // Assert
        Assert.NotEmpty(result);
        Assert.Contains(result, c => c.ChargeType == "Detention");
        Assert.Contains(result, c => c.ChargeType == "Unloading");
    }

    [Fact]
    public async Task GetByCustomerAsync_LumShipToCustomer_ReturnsLumCharges()
    {
        // Arrange — 10008 has 6 LUM + 5 Detention charges (Ship-To level)
        var repo = new MockAccessorialRepository();
        var since = DateTime.UtcNow.AddMonths(-13);

        // Act
        var result = (await repo.GetByCustomerAsync("10008", since)).ToList();

        // Assert
        Assert.NotEmpty(result);
        Assert.Contains(result, c => c.ChargeType == "LUM");
    }

    [Fact]
    public async Task GetByCustomerAsync_FtlCustomer_ReturnsEmpty()
    {
        // Arrange — 10001 has no accessorial charges in seed data
        var repo = new MockAccessorialRepository();
        var since = DateTime.UtcNow.AddMonths(-13);

        // Act
        var result = (await repo.GetByCustomerAsync("10001", since)).ToList();

        // Assert
        Assert.Empty(result);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  MockModelSettingsRepository
    //  Note: _store is static. UpsertAsync test uses an existing key (no count change)
    //  so GetAllAsync_ReturnsExactlyElevenSettings is order-independent.
    // ═══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task GetAllAsync_ModelSettings_ReturnsExactlyElevenSettings()
    {
        // Arrange — SeedData defines exactly 11 ModelSettings by spec (SPEC.md F26)
        var repo = new MockModelSettingsRepository();

        // Act
        var result = (await repo.GetAllAsync()).ToList();

        // Assert
        Assert.Equal(11, result.Count);
    }

    [Fact]
    public async Task GetAllAsync_ModelSettings_ContainsFscRatePerMileWithExpectedValue()
    {
        // Arrange
        var repo = new MockModelSettingsRepository();

        // Act
        var result = (await repo.GetAllAsync()).ToList();

        // Assert
        var setting = result.SingleOrDefault(s => s.SettingKey == "FscRatePerMile");
        Assert.NotNull(setting);
        Assert.Equal("0.479", setting.SettingValue);
    }

    [Fact]
    public async Task UpsertAsync_ExistingKey_UpdatesValueInMemoryWithoutDuplicating()
    {
        // Arrange — update MarketAdjustmentFactor (seed value "0.167") to a new value
        // Using this key preserves the FscRatePerMile test and keeps count at exactly 11
        var repo = new MockModelSettingsRepository();
        var updatedSetting = new ModelSetting(
            "MarketAdjustmentFactor", "0.200", "tester", DateTime.UtcNow);

        // Act
        await repo.UpsertAsync(updatedSetting);
        var allSettings = (await repo.GetAllAsync()).ToList();

        // Assert — value updated, no duplicate entry for this key
        var setting = allSettings.Single(s => s.SettingKey == "MarketAdjustmentFactor");
        Assert.Equal("0.200", setting.SettingValue);
        Assert.Equal(1, allSettings.Count(s => s.SettingKey == "MarketAdjustmentFactor"));
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  MockModelRunRepository
    //  Note: _runs and _results are static. Tests use unique RunIds to avoid
    //  collisions with seed data and across tests within the same run.
    // ═══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task GetHistoryAsync_ReturnsAtLeastTwoSeedRuns()
    {
        // Arrange — SeedData seeds 2 completed runs (run-20260408-0001, run-20260412-0001)
        var repo = new MockModelRunRepository();

        // Act
        var result = (await repo.GetHistoryAsync()).ToList();

        // Assert — >= rather than == because CreateRunAsync tests may have added entries
        Assert.True(result.Count >= 2, $"Expected at least 2 runs, got {result.Count}");
    }

    [Fact]
    public async Task CreateRunAsync_AddsRunVisibleInGetHistoryAsync()
    {
        // Arrange
        var repo = new MockModelRunRepository();
        var run = new ModelRunHistory(
            "run-test-create-001",
            "tester@test.com",
            DateTime.UtcNow,
            null,
            ModelRunStatus.Running,
            null);

        // Act
        await repo.CreateRunAsync(run);
        var history = (await repo.GetHistoryAsync()).ToList();

        // Assert
        Assert.Contains(history, r => r.RunId == "run-test-create-001");
    }

    [Fact]
    public async Task UpdateRunAsync_UpdatesRunStatusInMemory()
    {
        // Arrange — create a unique run then transition its status
        var repo = new MockModelRunRepository();
        var run = new ModelRunHistory(
            "run-test-update-001",
            "tester@test.com",
            DateTime.UtcNow,
            null,
            ModelRunStatus.Queued,
            null);
        await repo.CreateRunAsync(run);

        var updatedRun = run with { Status = ModelRunStatus.Failed };

        // Act
        await repo.UpdateRunAsync(updatedRun);
        var history = (await repo.GetHistoryAsync()).ToList();

        // Assert
        var found = history.Single(r => r.RunId == "run-test-update-001");
        Assert.Equal(ModelRunStatus.Failed, found.Status);
    }

    [Fact]
    public async Task GetByIdAsync_KnownSeedRunId_ReturnsCorrectRun()
    {
        // Arrange — "run-20260408-0001" is a known seed run (Scheduled, Complete)
        var repo = new MockModelRunRepository();

        // Act
        var result = await repo.GetByIdAsync("run-20260408-0001");

        // Assert
        Assert.NotNull(result);
        Assert.Equal("run-20260408-0001", result.RunId);
    }

    [Fact]
    public async Task SaveResultsAsync_ThenGetResultsAsync_ReturnsAllStoredResultsForRunId()
    {
        // Arrange — use a unique RunId not present in seed data
        var repo = new MockModelRunRepository();
        const string uniqueRunId = "run-test-results-001";
        var results = new List<ModelRunResult>
        {
            new("res-T01", uniqueRunId, "10001", "360", 0.04702),
            new("res-T02", uniqueRunId, "10001", "960", 0.03204),
        };

        // Act
        await repo.SaveResultsAsync(results);
        var retrieved = (await repo.GetResultsAsync(uniqueRunId)).ToList();

        // Assert
        Assert.Equal(2, retrieved.Count);
        Assert.All(retrieved, r => Assert.Equal(uniqueRunId, r.RunId));
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  MockLumperRepository
    //  Note: _store is static. Add/Remove tests use unique customer numbers
    //  ("99997", "99998") so seed customers "10008" and "10009-P" are untouched.
    // ═══════════════════════════════════════════════════════════════════════════

    [Fact]
    public async Task GetAllAsync_LumperCustomers_ReturnsAtLeastTwoCustomers()
    {
        // Arrange — SeedData seeds 2 lumper customers (10008 ShipTo, 10009-P Parent)
        var repo = new MockLumperRepository();

        // Act
        var result = (await repo.GetAllAsync()).ToList();

        // Assert — >= rather than == because AddAsync tests may have added entries
        Assert.True(result.Count >= 2, $"Expected at least 2 lumper customers, got {result.Count}");
    }

    [Fact]
    public async Task ExistsAsync_KnownShipToLumperCustomer_ReturnsTrue()
    {
        // Arrange — 10008 Harbor Distribution Inc. is seeded as a Ship-To level lumper
        var repo = new MockLumperRepository();

        // Act
        var exists = await repo.ExistsAsync("10008");

        // Assert
        Assert.True(exists);
    }

    [Fact]
    public async Task ExistsAsync_UnknownCustomer_ReturnsFalse()
    {
        // Arrange — "NOTLISTED" is not in seed data or added by any test
        var repo = new MockLumperRepository();

        // Act
        var exists = await repo.ExistsAsync("NOTLISTED");

        // Assert
        Assert.False(exists);
    }

    [Fact]
    public async Task AddAsync_NewLumperCustomer_AppearsInGetAllAsync()
    {
        // Arrange — unique customer number avoids conflicts with seed data
        var repo = new MockLumperRepository();
        var newCustomer = new LumperCustomer(
            "99998",
            LumperLevel.ShipTo,
            "tester@test.com",
            new DateTime(2026, 4, 15, 0, 0, 0, DateTimeKind.Utc));

        // Act
        await repo.AddAsync(newCustomer);
        var all = (await repo.GetAllAsync()).ToList();

        // Assert
        Assert.Contains(all, c => c.CustomerNumber == "99998");
    }

    [Fact]
    public async Task RemoveAsync_ExistingLumperCustomer_NoLongerExistsInStore()
    {
        // Arrange — add a unique customer then remove it; seed customers are unaffected
        var repo = new MockLumperRepository();
        var tempCustomer = new LumperCustomer(
            "99997",
            LumperLevel.ShipTo,
            "tester@test.com",
            new DateTime(2026, 4, 15, 0, 0, 0, DateTimeKind.Utc));
        await repo.AddAsync(tempCustomer);

        // Act
        await repo.RemoveAsync("99997");

        // Assert
        var exists = await repo.ExistsAsync("99997");
        Assert.False(exists);
    }
}
