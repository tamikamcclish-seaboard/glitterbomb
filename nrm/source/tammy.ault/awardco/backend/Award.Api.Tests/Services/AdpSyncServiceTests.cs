using Award.Api.Data;
using Award.Api.Models;
using Award.Api.Services;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using NSubstitute;
using NSubstitute.ExceptionExtensions;

namespace Award.Api.Tests.Services;

public class AdpSyncServiceTests : IDisposable
{
    private readonly AwardDbContext _db;
    private readonly IAdpClient _adpClient;
    private readonly AdpSyncService _sut;

    public AdpSyncServiceTests()
    {
        var options = new DbContextOptionsBuilder<AwardDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
        _db = new AwardDbContext(options);
        _adpClient = Substitute.For<IAdpClient>();
        var logger = Substitute.For<ILogger<AdpSyncService>>();
        _sut = new AdpSyncService(_db, _adpClient, logger);
    }

    [Fact]
    public async Task Sync_CreatesNewEmployees()
    {
        _adpClient.GetEmployeesAsync().Returns(new[]
        {
            new AdpEmployeeRecord("ADP100", "F100", "Alice", "Johnson",
                "alice@seaboardfoods.com", new DateTime(1990, 5, 15),
                new DateTime(2020, 1, 10), "KC", "Salaried", null, true),
            new AdpEmployeeRecord("ADP101", "F101", "Carlos", "Martinez",
                null, new DateTime(1985, 8, 22),
                new DateTime(2019, 3, 5), "Plant Ops", "Hourly", null, false)
        });

        var result = await _sut.SyncEmployeesAsync();

        result.Status.Should().Be("Completed");
        result.RecordsCreated.Should().Be(2);
        result.RecordsUpdated.Should().Be(0);

        var employees = await _db.Employees.ToListAsync();
        employees.Should().HaveCount(2);
        employees.Should().Contain(e => e.FirstName == "Alice" && e.CostCenter == "KC");
        employees.Should().Contain(e => e.FirstName == "Carlos" && !e.HasCompanyEmail);
    }

    [Fact]
    public async Task Sync_UpdatesExistingEmployees()
    {
        // Pre-existing employee
        _db.Employees.Add(new Employee
        {
            AdpEmployeeId = "ADP200",
            FileNumber = "F200",
            FirstName = "Old",
            LastName = "Name",
            CostCenter = "KC",
            PayGroup = "Salaried",
            BirthDate = new DateTime(1990, 1, 1),
            HireDate = new DateTime(2020, 1, 1)
        });
        await _db.SaveChangesAsync();

        _adpClient.GetEmployeesAsync().Returns(new[]
        {
            new AdpEmployeeRecord("ADP200", "F200", "New", "Name",
                "new.name@seaboardfoods.com", new DateTime(1990, 1, 1),
                new DateTime(2020, 1, 1), "Plant Ops", "Hourly", null, true)
        });

        var result = await _sut.SyncEmployeesAsync();

        result.RecordsCreated.Should().Be(0);
        result.RecordsUpdated.Should().Be(1);

        var employee = await _db.Employees.SingleAsync();
        employee.FirstName.Should().Be("New");
        employee.CostCenter.Should().Be("Plant Ops");
        employee.HasCompanyEmail.Should().BeTrue();
        employee.LastSyncedAt.Should().NotBeNull();
    }

    [Fact]
    public async Task Sync_ResolvesManagerRelationships()
    {
        _adpClient.GetEmployeesAsync().Returns(new[]
        {
            new AdpEmployeeRecord("ADP300", "F300", "Boss", "Manager",
                "boss@seaboardfoods.com", new DateTime(1980, 1, 1),
                new DateTime(2010, 1, 1), "KC", "Salaried", null, true),
            new AdpEmployeeRecord("ADP301", "F301", "Worker", "Bee",
                null, new DateTime(1995, 6, 15),
                new DateTime(2022, 6, 1), "Animal Ops", "Hourly", "ADP300", false)
        });

        var result = await _sut.SyncEmployeesAsync();

        result.RecordsCreated.Should().Be(2);
        var worker = await _db.Employees.SingleAsync(e => e.AdpEmployeeId == "ADP301");
        var boss = await _db.Employees.SingleAsync(e => e.AdpEmployeeId == "ADP300");
        worker.ManagerId.Should().Be(boss.Id);
    }

    [Fact]
    public async Task Sync_LogsIntegrationRecord()
    {
        _adpClient.GetEmployeesAsync().Returns(Array.Empty<AdpEmployeeRecord>());

        await _sut.SyncEmployeesAsync();

        var logs = await _db.IntegrationLogs.ToListAsync();
        logs.Should().ContainSingle();
        logs[0].IntegrationType.Should().Be(IntegrationType.ADPSync);
        logs[0].Status.Should().Be(IntegrationStatus.Completed);
        logs[0].Direction.Should().Be(IntegrationDirection.Inbound);
    }

    [Fact]
    public async Task Sync_HandlesClientError()
    {
        _adpClient.GetEmployeesAsync().ThrowsAsync(new HttpRequestException("Connection refused"));

        var result = await _sut.SyncEmployeesAsync();

        result.Status.Should().Be("Failed");
        result.ErrorMessage.Should().Contain("Connection refused");

        var log = await _db.IntegrationLogs.OrderByDescending(l => l.Id).FirstAsync();
        log.Status.Should().Be(IntegrationStatus.Failed);
        log.ErrorMessage.Should().Contain("Connection refused");
    }

    [Fact]
    public async Task Sync_MixesCreatesAndUpdates()
    {
        _db.Employees.Add(new Employee
        {
            AdpEmployeeId = "ADP400",
            FileNumber = "F400",
            FirstName = "Existing",
            LastName = "Employee",
            CostCenter = "KC",
            PayGroup = "Salaried",
            BirthDate = new DateTime(1990, 1, 1),
            HireDate = new DateTime(2020, 1, 1)
        });
        await _db.SaveChangesAsync();

        _adpClient.GetEmployeesAsync().Returns(new[]
        {
            new AdpEmployeeRecord("ADP400", "F400", "Existing", "Updated",
                null, new DateTime(1990, 1, 1),
                new DateTime(2020, 1, 1), "KC", "Salaried", null, false),
            new AdpEmployeeRecord("ADP401", "F401", "Brand", "New",
                "brand.new@seaboardfoods.com", new DateTime(1995, 5, 5),
                new DateTime(2024, 1, 15), "Plant Ops", "Hourly", null, true)
        });

        var result = await _sut.SyncEmployeesAsync();

        result.RecordsProcessed.Should().Be(2);
        result.RecordsCreated.Should().Be(1);
        result.RecordsUpdated.Should().Be(1);
    }

    public void Dispose()
    {
        _db.Dispose();
    }
}
