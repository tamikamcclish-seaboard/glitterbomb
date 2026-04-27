using Award.Api.Data;
using Award.Api.DTOs.Employees;
using Award.Api.Models;
using Award.Api.Services;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;

namespace Award.Api.Tests.Services;

public class EmployeeServiceTests : IDisposable
{
    private readonly AwardDbContext _db;
    private readonly EmployeeService _sut;

    public EmployeeServiceTests()
    {
        var options = new DbContextOptionsBuilder<AwardDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
        _db = new AwardDbContext(options);
        _sut = new EmployeeService(_db);

        SeedTestData();
    }

    private void SeedTestData()
    {
        var manager = new Employee
        {
            Id = 1,
            AdpEmployeeId = "ADP001",
            FileNumber = "F001",
            FirstName = "Jane",
            LastName = "Smith",
            Email = "jane.smith@seaboardfoods.com",
            BirthDate = new DateTime(1985, 3, 15),
            HireDate = new DateTime(2015, 1, 10),
            CostCenter = "KC",
            PayGroup = "Salaried",
            HasCompanyEmail = true,
            IsActive = true
        };

        var employee1 = new Employee
        {
            Id = 2,
            AdpEmployeeId = "ADP002",
            FileNumber = "F002",
            FirstName = "John",
            LastName = "Doe",
            Email = null,
            BirthDate = new DateTime(1990, 7, 20),
            HireDate = new DateTime(2020, 6, 1),
            CostCenter = "Animal Ops",
            PayGroup = "Hourly",
            HasCompanyEmail = false,
            IsActive = true,
            ManagerId = 1
        };

        var employee2 = new Employee
        {
            Id = 3,
            AdpEmployeeId = "ADP003",
            FileNumber = "F003",
            FirstName = "Maria",
            LastName = "Garcia",
            Email = "maria.garcia@seaboardfoods.com",
            BirthDate = new DateTime(1988, 11, 5),
            HireDate = new DateTime(2018, 3, 15),
            CostCenter = "Plant Ops",
            PayGroup = "Salaried",
            HasCompanyEmail = true,
            IsActive = true,
            ManagerId = 1
        };

        var inactive = new Employee
        {
            Id = 4,
            AdpEmployeeId = "ADP004",
            FileNumber = "F004",
            FirstName = "Bob",
            LastName = "Wilson",
            Email = "bob.wilson@seaboardfoods.com",
            BirthDate = new DateTime(1975, 1, 1),
            HireDate = new DateTime(2010, 1, 1),
            CostCenter = "KC",
            PayGroup = "Salaried",
            HasCompanyEmail = true,
            IsActive = false,
            ManagerId = 1
        };

        _db.Employees.AddRange(manager, employee1, employee2, inactive);
        _db.SaveChanges();
    }

    [Fact]
    public async Task GetEmployees_ReturnsAll_WhenNoFilter()
    {
        var result = await _sut.GetEmployeesAsync(new EmployeeFilterDto());

        result.TotalCount.Should().Be(4);
        result.Items.Should().HaveCount(4);
    }

    [Fact]
    public async Task GetEmployees_FiltersByCostCenter()
    {
        var result = await _sut.GetEmployeesAsync(new EmployeeFilterDto { CostCenter = "KC" });

        result.TotalCount.Should().Be(2);
        result.Items.Should().AllSatisfy(e => e.CostCenter.Should().Be("KC"));
    }

    [Fact]
    public async Task GetEmployees_FiltersByEmailStatus()
    {
        var result = await _sut.GetEmployeesAsync(new EmployeeFilterDto { HasCompanyEmail = false });

        result.TotalCount.Should().Be(1);
        result.Items.Single().FirstName.Should().Be("John");
    }

    [Fact]
    public async Task GetEmployees_FiltersByActiveStatus()
    {
        var result = await _sut.GetEmployeesAsync(new EmployeeFilterDto { IsActive = true });

        result.TotalCount.Should().Be(3);
        result.Items.Should().AllSatisfy(e => e.IsActive.Should().BeTrue());
    }

    [Fact]
    public async Task GetEmployees_SearchByName()
    {
        var result = await _sut.GetEmployeesAsync(new EmployeeFilterDto { Search = "garcia" });

        result.TotalCount.Should().Be(1);
        result.Items.Single().LastName.Should().Be("Garcia");
    }

    [Fact]
    public async Task GetEmployees_SearchByAdpId()
    {
        var result = await _sut.GetEmployeesAsync(new EmployeeFilterDto { Search = "ADP002" });

        result.TotalCount.Should().Be(1);
        result.Items.Single().AdpEmployeeId.Should().Be("ADP002");
    }

    [Fact]
    public async Task GetEmployees_PaginatesCorrectly()
    {
        var result = await _sut.GetEmployeesAsync(new EmployeeFilterDto { Page = 1, PageSize = 2 });

        result.TotalCount.Should().Be(4);
        result.Items.Should().HaveCount(2);
        result.Page.Should().Be(1);
        result.PageSize.Should().Be(2);
        result.TotalPages.Should().Be(2);
    }

    [Fact]
    public async Task GetEmployees_OrdersByLastNameThenFirstName()
    {
        var result = await _sut.GetEmployeesAsync(new EmployeeFilterDto());

        result.Items[0].LastName.Should().Be("Doe");
        result.Items[1].LastName.Should().Be("Garcia");
        result.Items[2].LastName.Should().Be("Smith");
        result.Items[3].LastName.Should().Be("Wilson");
    }

    [Fact]
    public async Task GetEmployees_IncludesManagerName()
    {
        var result = await _sut.GetEmployeesAsync(new EmployeeFilterDto { CostCenter = "Animal Ops" });

        result.Items.Single().ManagerName.Should().Be("Jane Smith");
    }

    [Fact]
    public async Task GetEmployees_ClampsPagesToValidRange()
    {
        var result = await _sut.GetEmployeesAsync(new EmployeeFilterDto { Page = 0, PageSize = 200 });

        result.Page.Should().Be(1);
        result.PageSize.Should().Be(100);
    }

    [Fact]
    public async Task GetEmployeeById_ReturnsEmployee()
    {
        var result = await _sut.GetEmployeeByIdAsync(2);

        result.Should().NotBeNull();
        result!.FirstName.Should().Be("John");
        result.ManagerName.Should().Be("Jane Smith");
    }

    [Fact]
    public async Task GetEmployeeById_ReturnsNull_WhenNotFound()
    {
        var result = await _sut.GetEmployeeByIdAsync(999);

        result.Should().BeNull();
    }

    [Fact]
    public async Task GetSyncStatus_ReturnsNeverRun_WhenNoLogs()
    {
        var result = await _sut.GetSyncStatusAsync();

        result.Status.Should().Be("NeverRun");
        result.LastSyncTime.Should().BeNull();
    }

    [Fact]
    public async Task GetSyncStatus_ReturnsLatestLog()
    {
        _db.IntegrationLogs.Add(new IntegrationLog
        {
            IntegrationType = IntegrationType.ADPSync,
            Status = IntegrationStatus.Completed,
            Direction = IntegrationDirection.Inbound,
            RecordCount = 42,
            StartedAt = DateTime.UtcNow.AddMinutes(-5),
            CompletedAt = DateTime.UtcNow
        });
        await _db.SaveChangesAsync();

        var result = await _sut.GetSyncStatusAsync();

        result.Status.Should().Be("Completed");
        result.RecordsProcessed.Should().Be(42);
    }

    public void Dispose()
    {
        _db.Dispose();
    }
}
