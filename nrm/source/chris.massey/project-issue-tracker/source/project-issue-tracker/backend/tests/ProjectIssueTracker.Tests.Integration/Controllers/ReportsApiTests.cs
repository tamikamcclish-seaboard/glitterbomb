using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using ProjectIssueTracker.Core.Entities;
using ProjectIssueTracker.Core.Enums;
using ProjectIssueTracker.Tests.Integration.Helpers;

namespace ProjectIssueTracker.Tests.Integration.Controllers;

public class ReportsApiTests : IDisposable
{
    private readonly ApiTestFactory _factory;
    private readonly int _projectId;

    public ReportsApiTests()
    {
        _factory = new ApiTestFactory();

        _ = _factory.Server;

        using var db = _factory.CreateDbContext();

        var project = new Project
        {
            ProjectCode = "RPT01",
            Name = "Reports Test Project",
            Status = ProjectStatus.Active,
            CreatedByUpn = "admin@test.com",
            CreatedDate = DateTime.UtcNow,
        };
        db.Projects.Add(project);
        db.SaveChanges();
        _projectId = project.Id;

        // Seed one issue for report content
        db.Issues.Add(new Issue
        {
            ProjectId = _projectId,
            IssueNumber = 1,
            Title = "Seeded Issue",
            Status = IssueStatus.Open,
            Severity = IssueSeverity.High,
            Priority = IssuePriority.P1,
            Category = IssueCategory.Bug,
            CreatedByUpn = "admin@test.com",
            CreatedDate = DateTime.UtcNow,
            RowVersion = [],
        });
        db.SaveChanges();
    }

    public void Dispose() => _factory.Dispose();

    private string ReportUrl(int projectId) => $"/api/projects/{projectId}/reports/status";

    // ── GET /status ───────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task GetStatusReport_ValidProject_Returns200()
    {
        var client = _factory.CreateAuthenticatedClient();

        var response = await client.GetAsync(ReportUrl(_projectId));

        response.StatusCode.Should().Be(HttpStatusCode.OK);

        var body = await response.Content.ReadFromJsonAsync<ReportBody>();
        body.Should().NotBeNull();
        body!.ProjectCode.Should().Be("RPT01");
        body.Issues.Should().HaveCount(1);
        body.Issues[0].IssueRef.Should().Be("RPT01-1");
    }

    [Fact]
    public async Task GetStatusReport_NonExistentProject_Returns404()
    {
        var client = _factory.CreateAuthenticatedClient();

        var response = await client.GetAsync(ReportUrl(99999));

        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task GetStatusReport_Unauthorized_Returns401()
    {
        var client = _factory.CreateClient();  // no auth header

        var response = await client.GetAsync(ReportUrl(_projectId));

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    // Minimal DTOs for deserialization
    private sealed record ReportIssue(string IssueRef, string Title);
    private sealed record ReportBody(string ProjectCode, string ProjectName, List<ReportIssue> Issues);
}
