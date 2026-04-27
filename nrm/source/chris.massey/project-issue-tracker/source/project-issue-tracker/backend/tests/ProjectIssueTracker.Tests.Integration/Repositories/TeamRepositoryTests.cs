using FluentAssertions;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Infrastructure.Persistence;
using ProjectIssueTracker.Infrastructure.Persistence.Repositories;
using ProjectIssueTracker.Tests.Integration.Helpers;

namespace ProjectIssueTracker.Tests.Integration.Repositories;

public class TeamRepositoryTests : IDisposable
{
    private readonly ProjectIssueTrackerDbContext _db;
    private readonly TeamRepository _sut;

    public TeamRepositoryTests()
    {
        _db = TestDbFactory.Create();
        _sut = new TeamRepository(_db);
    }

    public void Dispose() => _db.Dispose();

    private static Team MakeTeam(string name = "Dev Team", bool isActive = true) => new()
    {
        Name = name,
        Description = $"{name} description",
        IsActive = isActive,
        CreatedByUpn = "admin@test.com",
        CreatedDate = DateTime.UtcNow,
    };

    [Fact]
    public async Task GetAllAsync_ActiveOnly_FiltersCorrectly()
    {
        _db.Teams.AddRange(MakeTeam("Active Team", isActive: true), MakeTeam("Inactive Team", isActive: false));
        await _db.SaveChangesAsync();

        var result = await _sut.GetAllAsync(activeOnly: true);

        result.Should().HaveCount(1);
        result[0].Name.Should().Be("Active Team");
    }

    [Fact]
    public async Task GetAllAsync_AllTeams_ReturnsAll()
    {
        _db.Teams.AddRange(MakeTeam("T1", isActive: true), MakeTeam("T2", isActive: false));
        await _db.SaveChangesAsync();

        var result = await _sut.GetAllAsync(activeOnly: false);

        result.Should().HaveCount(2);
    }

    [Fact]
    public async Task CreateAsync_SetsId()
    {
        var team = MakeTeam("New Team");

        var created = await _sut.CreateAsync(team);

        created.Id.Should().BeGreaterThan(0);
        _db.Teams.Find(created.Id).Should().NotBeNull();
    }

    [Fact]
    public async Task UpdateAsync_ChangesName()
    {
        var team = MakeTeam("Original Name");
        _db.Teams.Add(team);
        await _db.SaveChangesAsync();

        team.Name = "Updated Name";
        await _sut.UpdateAsync(team);

        var reloaded = await _db.Teams.FindAsync(team.Id);
        reloaded!.Name.Should().Be("Updated Name");
    }

    [Fact]
    public async Task GetByIdAsync_NotFound_ReturnsNull()
    {
        var result = await _sut.GetByIdAsync(9999);

        result.Should().BeNull();
    }

    [Fact]
    public async Task GetByIdAsync_Found_ReturnsTeam()
    {
        var team = MakeTeam("Find Me");
        _db.Teams.Add(team);
        await _db.SaveChangesAsync();

        var result = await _sut.GetByIdAsync(team.Id);

        result.Should().NotBeNull();
        result!.Name.Should().Be("Find Me");
    }
}
