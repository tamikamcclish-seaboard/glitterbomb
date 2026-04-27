using Microsoft.Data.SqlClient;

namespace FarmPurchaseRequest.Api;

public static class DbInitializer
{
    public static void Initialize(string connectionString, IWebHostEnvironment env)
    {
        if (!env.IsDevelopment()) return;

        EnsureDatabase(connectionString);
        RunScript(connectionString, "schema.sql");
        RunScript(connectionString, "seed.sql");
    }

    private static void EnsureDatabase(string connectionString)
    {
        var builder = new SqlConnectionStringBuilder(connectionString);
        var dbName = builder.InitialCatalog;
        builder.InitialCatalog = "master";

        using var conn = new SqlConnection(builder.ConnectionString);
        conn.Open();

        using var cmd = conn.CreateCommand();
        cmd.CommandText = $"""
            IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = @db)
                CREATE DATABASE [{dbName}]
            """;
        cmd.Parameters.AddWithValue("@db", dbName);
        cmd.ExecuteNonQuery();
    }

    private static void RunScript(string connectionString, string fileName)
    {
        var scriptPath = FindScript(fileName);
        if (scriptPath is null) return;

        var sql = File.ReadAllText(scriptPath);
        using var conn = new SqlConnection(connectionString);
        conn.Open();

        using var cmd = conn.CreateCommand();
        cmd.CommandText = sql;
        cmd.ExecuteNonQuery();
    }

    private static string? FindScript(string fileName)
    {
        // Look in the persistence folder relative to the project
        var dir = Directory.GetCurrentDirectory();
        var candidates = new[]
        {
            Path.Combine(dir, "..", "..", "persistence", fileName),
            Path.Combine(dir, "..", "persistence", fileName),
            Path.Combine(dir, "persistence", fileName),
        };

        foreach (var path in candidates)
        {
            var full = Path.GetFullPath(path);
            if (File.Exists(full)) return full;
        }

        return null;
    }
}
