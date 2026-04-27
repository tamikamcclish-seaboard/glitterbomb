using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using ProjectIssueTracker.Infrastructure.Persistence;

namespace ProjectIssueTracker.Tests.Integration.Helpers;

public static class TestDbFactory
{
    /// <summary>
    /// Creates a ProjectIssueTrackerDbContext backed by an in-memory SQLite database.
    /// The returned context owns the underlying connection; dispose the context when done.
    /// </summary>
    public static ProjectIssueTrackerDbContext Create()
    {
        var connection = new SqliteConnection("DataSource=:memory:");
        connection.Open();

        var options = new DbContextOptionsBuilder<ProjectIssueTrackerDbContext>()
            .UseSqlite(connection)
            .Options;

        var db = new ProjectIssueTrackerDbContext(options);
        db.Database.EnsureCreated();
        return db;
    }
}
