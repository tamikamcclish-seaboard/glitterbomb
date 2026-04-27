using Award.Api.Data;
using Award.Api.Models;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;

namespace Award.Api.Tests.Data;

public class AwardDbContextTests
{
    private AwardDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AwardDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
        var context = new AwardDbContext(options);
        context.Database.EnsureCreated();
        return context;
    }

    [Fact]
    public void SeedData_RecognitionRules_Created()
    {
        using var context = CreateContext();
        var rules = context.RecognitionRules.ToList();

        rules.Should().HaveCount(4);
        rules.Should().Contain(r => r.EventType == EventType.Birthday);
        rules.Should().Contain(r => r.EventType == EventType.ServiceAnniversary);
        rules.Should().Contain(r => r.EventType == EventType.MilestoneAnniversary);
        rules.Should().Contain(r => r.EventType == EventType.FirstDay);
    }

    [Fact]
    public void SeedData_RewardSchedule_Created()
    {
        using var context = CreateContext();
        var schedules = context.RewardSchedules.OrderBy(s => s.MilestoneYear).ToList();

        schedules.Should().HaveCount(8);
        schedules.First().MilestoneYear.Should().Be(5);
        schedules.First().RewardAmount.Should().Be(50m);
        schedules.Last().MilestoneYear.Should().Be(40);
        schedules.Last().RewardAmount.Should().Be(750m);
    }

    [Fact]
    public void SeedData_BudgetAllocations_Created()
    {
        using var context = CreateContext();
        var budgets = context.BudgetAllocations.ToList();

        budgets.Should().HaveCount(3);
        budgets.Should().Contain(b => b.CostCenter == "Animal Ops" && b.AnnualBudget == 31500m);
        budgets.Should().Contain(b => b.CostCenter == "Plant Ops" && b.AnnualBudget == 31500m);
        budgets.Should().Contain(b => b.CostCenter == "KC" && b.AnnualBudget == 7000m);
    }

    [Fact]
    public void SeedData_SystemSettings_Created()
    {
        using var context = CreateContext();
        var settings = context.SystemSettings.ToList();

        settings.Should().HaveCount(3);
        settings.Should().Contain(s => s.Key == "DataRetentionYears" && s.Value == "7");
        settings.Should().Contain(s => s.Key == "TokenExpiryDays" && s.Value == "30");
    }

    [Fact]
    public void Employee_ManagerRelationship_Works()
    {
        using var context = CreateContext();
        var manager = new Employee
        {
            AdpEmployeeId = "MGR-001",
            FileNumber = "F001",
            FirstName = "Jane",
            LastName = "Manager",
            CostCenter = "KC",
            PayGroup = "Biweekly",
            BirthDate = new DateTime(1985, 6, 15),
            HireDate = new DateTime(2015, 1, 10),
            HasCompanyEmail = true,
            Email = "jane.manager@seaboardfoods.com"
        };
        context.Employees.Add(manager);
        context.SaveChanges();

        var employee = new Employee
        {
            AdpEmployeeId = "EMP-001",
            FileNumber = "F002",
            FirstName = "John",
            LastName = "Worker",
            CostCenter = "KC",
            PayGroup = "Weekly",
            BirthDate = new DateTime(1990, 3, 20),
            HireDate = new DateTime(2021, 5, 1),
            HasCompanyEmail = false,
            ManagerId = manager.Id
        };
        context.Employees.Add(employee);
        context.SaveChanges();

        var loaded = context.Employees.Include(e => e.Manager).First(e => e.Id == employee.Id);
        loaded.Manager.Should().NotBeNull();
        loaded.Manager!.FirstName.Should().Be("Jane");
    }

    [Fact]
    public void RecognitionEvent_WithReward_Works()
    {
        using var context = CreateContext();
        var employee = new Employee
        {
            AdpEmployeeId = "EMP-002",
            FileNumber = "F003",
            FirstName = "Sam",
            LastName = "Milestone",
            CostCenter = "Plant Ops",
            PayGroup = "Weekly",
            BirthDate = new DateTime(1980, 12, 1),
            HireDate = new DateTime(2016, 4, 10),
            HasCompanyEmail = true,
            Email = "sam@seaboardfoods.com"
        };
        context.Employees.Add(employee);
        context.SaveChanges();

        var evt = new RecognitionEvent
        {
            EmployeeId = employee.Id,
            EventType = EventType.MilestoneAnniversary,
            EventDate = new DateTime(2026, 4, 10),
            YearsOfService = 10,
            DeliveryMethod = DeliveryMethod.Email,
            HasMonetaryReward = true,
            RewardAmount = 100m
        };
        context.RecognitionEvents.Add(evt);
        context.SaveChanges();

        var reward = new RewardTransaction
        {
            RecognitionEventId = evt.Id,
            EmployeeId = employee.Id,
            EmployeeName = employee.FullName,
            AdpEmployeeId = employee.AdpEmployeeId,
            FileNumber = employee.FileNumber,
            MonetaryAmount = 100m,
            CostCenter = employee.CostCenter,
            PayGroup = employee.PayGroup,
            RedemptionToken = "test-token-123",
            TokenExpiresAt = DateTime.UtcNow.AddDays(30)
        };
        context.RewardTransactions.Add(reward);
        context.SaveChanges();

        var loaded = context.RecognitionEvents
            .Include(e => e.RewardTransaction)
            .First(e => e.Id == evt.Id);
        loaded.RewardTransaction.Should().NotBeNull();
        loaded.RewardTransaction!.MonetaryAmount.Should().Be(100m);
    }
}
