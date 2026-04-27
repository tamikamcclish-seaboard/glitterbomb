using FluentAssertions;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Core.Repositories;
using ProjectIssueTracker.Infrastructure.Persistence;
using ProjectIssueTracker.Infrastructure.Persistence.Repositories;
using ProjectIssueTracker.Tests.Integration.Helpers;

namespace ProjectIssueTracker.Tests.Integration.Repositories;

public class IssueRepositoryTests : IDisposable
{
    private readonly ProjectIssueTrackerDbContext _db;
    private readonly IssueRepository _sut;

    public IssueRepositoryTests()
    {
        _db = TestDbFactory.Create();
        _sut = new IssueRepository(_db);
    }

    public void Dispose() => _db.Dispose();

    private static Project SeedProject(ProjectIssueTrackerDbContext db, string code = "PROJ01")
    {
        var project = new Project
        {
            ProjectCode = code,
            Name = $"Project {code}",
            Status = ProjectStatus.Active,
            CreatedByUpn = "admin@test.com",
            CreatedDate = DateTime.UtcNow,
        };
        db.Projects.Add(project);
        db.SaveChanges();
        return project;
    }

    private static Issue MakeIssue(int projectId, int issueNumber = 1, IssueStatus status = IssueStatus.Open) => new()
    {
        ProjectId = projectId,
        IssueNumber = issueNumber,
        Title = $"Issue {issueNumber}",
        Status = status,
        Severity = IssueSeverity.Medium,
        Priority = IssuePriority.P1,
        Category = IssueCategory.Bug,
        CreatedByUpn = "creator@test.com",
        CreatedDate = DateTime.UtcNow,
        RowVersion = Array.Empty<byte>(),
    };

    [Fact]
    public async Task CreateAsync_PersistsAndReturnsId()
    {
        var project = SeedProject(_db);
        var issue = MakeIssue(project.Id);

        var created = await _sut.CreateAsync(issue);

        created.Id.Should().BeGreaterThan(0);
        _db.Issues.Find(created.Id).Should().NotBeNull();
    }

    [Fact]
    public async Task GetByProjectAsync_NoFilter_ReturnsAllForProject()
    {
        var project = SeedProject(_db);
        _db.Issues.AddRange(MakeIssue(project.Id, 1), MakeIssue(project.Id, 2));
        await _db.SaveChangesAsync();

        var result = await _sut.GetByProjectAsync(project.Id, new IssueFilter());

        result.Should().HaveCount(2);
    }

    [Fact]
    public async Task GetByProjectAsync_AssigneeFilter_ReturnsSubset()
    {
        // Status/Severity/Priority/Category filters use enum.ToString() which is not translatable
        // in SQLite. Use AssigneeUpn (a direct string field) to verify filter logic in-process.
        var project = SeedProject(_db);
        var withAssignee = MakeIssue(project.Id, 1);
        withAssignee.AssigneeUpn = "alice@test.com";
        var withoutAssignee = MakeIssue(project.Id, 2);
        _db.Issues.AddRange(withAssignee, withoutAssignee);
        await _db.SaveChangesAsync();

        var result = await _sut.GetByProjectAsync(project.Id, new IssueFilter { AssigneeUpn = "alice@test.com" });

        result.Should().HaveCount(1);
        result[0].AssigneeUpn.Should().Be("alice@test.com");
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsIssue()
    {
        var project = SeedProject(_db);
        var issue = MakeIssue(project.Id, 3);
        _db.Issues.Add(issue);
        await _db.SaveChangesAsync();

        var result = await _sut.GetByIdAsync(issue.Id);

        result.Should().NotBeNull();
        result!.Id.Should().Be(issue.Id);
        result.Title.Should().Be("Issue 3");
    }

    [Fact]
    public async Task GetByNumberAsync_ReturnsIssue()
    {
        var project = SeedProject(_db);
        var issue = MakeIssue(project.Id, 5);
        _db.Issues.Add(issue);
        await _db.SaveChangesAsync();

        var result = await _sut.GetByNumberAsync(project.Id, 5);

        result.Should().NotBeNull();
        result!.IssueNumber.Should().Be(5);
        result.ProjectId.Should().Be(project.Id);
    }

    [Fact]
    public async Task GetNextIssueNumberAsync_ReturnsMaxPlusOne()
    {
        var project = SeedProject(_db);
        _db.Issues.AddRange(
            MakeIssue(project.Id, 1),
            MakeIssue(project.Id, 2),
            MakeIssue(project.Id, 3));
        await _db.SaveChangesAsync();

        var result = await _sut.GetNextIssueNumberAsync(project.Id);

        result.Should().Be(4);
    }

    [Fact]
    public async Task UpdateAsync_PersistsChange()
    {
        var project = SeedProject(_db);
        var issue = MakeIssue(project.Id, 1);
        _db.Issues.Add(issue);
        await _db.SaveChangesAsync();

        issue.Title = "Updated Title";
        await _sut.UpdateAsync(issue);

        var reloaded = await _db.Issues.FindAsync(issue.Id);
        reloaded!.Title.Should().Be("Updated Title");
    }
}
