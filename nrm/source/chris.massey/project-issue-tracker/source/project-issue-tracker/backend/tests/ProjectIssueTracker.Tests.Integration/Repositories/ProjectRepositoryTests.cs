using FluentAssertions;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Infrastructure.Persistence;
using ProjectIssueTracker.Infrastructure.Persistence.Repositories;
using ProjectIssueTracker.Tests.Integration.Helpers;

namespace ProjectIssueTracker.Tests.Integration.Repositories;

public class ProjectRepositoryTests : IDisposable
{
    private readonly ProjectIssueTrackerDbContext _db;
    private readonly ProjectRepository _sut;

    public ProjectRepositoryTests()
    {
        _db = TestDbFactory.Create();
        _sut = new ProjectRepository(_db);
    }

    public void Dispose() => _db.Dispose();

    private static Project MakeProject(string code = "PROJ01", string createdBy = "admin@test.com") => new()
    {
        ProjectCode = code,
        Name = $"Project {code}",
        Status = ProjectStatus.Active,
        CreatedByUpn = createdBy,
        CreatedDate = DateTime.UtcNow,
    };

    [Fact]
    public async Task GetAllAsync_Admin_ReturnsAllProjects()
    {
        _db.Projects.AddRange(MakeProject("P001"), MakeProject("P002"));
        await _db.SaveChangesAsync();

        var result = await _sut.GetAllAsync("any@test.com", isAdmin: true);

        result.Should().HaveCount(2);
    }

    [Fact]
    public async Task GetAllAsync_NonAdmin_ReturnsMemberProjectsOnly()
    {
        var p1 = MakeProject("P001");
        var p2 = MakeProject("P002");
        _db.Projects.AddRange(p1, p2);
        await _db.SaveChangesAsync();

        // Add active membership on p1 only
        _db.ProjectMembers.Add(new ProjectMember
        {
            ProjectId = p1.Id,
            UserUpn = "member@test.com",
            DisplayName = "Member",
            Role = "Member",
            AddedByUpn = "admin@test.com",
            AddedDate = DateTime.UtcNow,
            IsActive = true,
        });
        await _db.SaveChangesAsync();

        var result = await _sut.GetAllAsync("member@test.com", isAdmin: false);

        result.Should().HaveCount(1);
        result[0].ProjectCode.Should().Be("P001");
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsProjectWithNavs()
    {
        var project = MakeProject("NAV01");
        _db.Projects.Add(project);
        await _db.SaveChangesAsync();

        var result = await _sut.GetByIdAsync(project.Id);

        result.Should().NotBeNull();
        result!.Id.Should().Be(project.Id);
        result.ProjectCode.Should().Be("NAV01");
    }

    [Fact]
    public async Task GetByIdAsync_NotFound_ReturnsNull()
    {
        var result = await _sut.GetByIdAsync(9999);

        result.Should().BeNull();
    }

    [Fact]
    public async Task GetByCodeAsync_ReturnsProject()
    {
        var project = MakeProject("CODE99");
        _db.Projects.Add(project);
        await _db.SaveChangesAsync();

        var result = await _sut.GetByCodeAsync("CODE99");

        result.Should().NotBeNull();
        result!.ProjectCode.Should().Be("CODE99");
    }

    [Fact]
    public async Task CreateAsync_PersistsAndReturnsWithId()
    {
        var project = MakeProject("NEW01");

        var created = await _sut.CreateAsync(project);

        created.Id.Should().BeGreaterThan(0);
        _db.Projects.Find(created.Id).Should().NotBeNull();
    }

    [Fact]
    public async Task UpdateAsync_PersistsChange()
    {
        var project = MakeProject("UPD01");
        _db.Projects.Add(project);
        await _db.SaveChangesAsync();

        project.Name = "Updated Name";
        await _sut.UpdateAsync(project);

        var reloaded = await _db.Projects.FindAsync(project.Id);
        reloaded!.Name.Should().Be("Updated Name");
    }
}
