using Azure.Identity;
using FluentValidation;
using FluentValidation.AspNetCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.Graph;
using Microsoft.OpenApi.Models;
using Serilog;
using QuestPDF.Infrastructure;
using StarLog.Api.Auth;
using StarLog.Api.Configuration;
using StarLog.Api.Data;
using StarLog.Api.Middleware;
using StarLog.Api.Repositories;
using StarLog.Api.Services;
using System.Text.Json;
using System.Text.Json.Serialization;

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    Log.Information("Starting StarLog API");

    // QuestPDF — community license for PDF export
    QuestPDF.Settings.License = LicenseType.Community;

    var builder = WebApplication.CreateBuilder(args);

    // Serilog — structured logging with console + Application Insights sinks
    builder.Host.UseSerilog((context, services, configuration) =>
    {
        configuration
            .ReadFrom.Configuration(context.Configuration)
            .ReadFrom.Services(services)
            .Enrich.FromLogContext()
            .Enrich.WithProperty("Application", "StarLog.Api")
            .WriteTo.Console();

        // Only add App Insights sink if connection string is configured
        var aiConnectionString = context.Configuration["ApplicationInsights:ConnectionString"];
        if (!string.IsNullOrEmpty(aiConnectionString))
        {
            var telemetryConfig = services.GetRequiredService<IServiceProvider>()
                .GetService<Microsoft.ApplicationInsights.Extensibility.TelemetryConfiguration>();
            if (telemetryConfig != null)
            {
                configuration.WriteTo.ApplicationInsights(telemetryConfig, TelemetryConverter.Traces);
            }
        }
    });

    // Application Insights
    builder.Services.AddApplicationInsightsTelemetry();

    // Controllers + JSON options
    builder.Services.AddControllers()
        .AddJsonOptions(options =>
        {
            options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
            options.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
            options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        });

    // FluentValidation — auto-register validators from this assembly
    builder.Services.AddFluentValidationAutoValidation();
    builder.Services.AddValidatorsFromAssemblyContaining<Program>();

    // Swagger / OpenAPI — dev only to avoid exposing API schema in production
    if (builder.Environment.IsDevelopment())
    {
        builder.Services.AddEndpointsApiExplorer();
        builder.Services.AddSwaggerGen(c =>
        {
            c.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "StarLog API",
                Version = "v1",
                Description = "Time tracking REST API for StarLog"
            });
        });
    }

    // CORS — permissive in development, restricted in production
    builder.Services.AddCors(options =>
    {
        options.AddDefaultPolicy(policy =>
        {
            var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
                ?? new[] { "http://localhost:4280", "http://localhost:5173" };

            policy.WithOrigins(allowedOrigins)
                  .AllowAnyHeader()
                  .AllowAnyMethod()
                  .AllowCredentials();
        });
    });

    // Health checks
    builder.Services.AddHealthChecks()
        .AddDbContextCheck<StarLogDbContext>();

    // Database — EF Core with SQL Server (production) or SQLite (local dev fallback)
    var connectionString = builder.Configuration.GetConnectionString("StarLogDb");
    if (builder.Environment.IsDevelopment() && string.IsNullOrEmpty(connectionString))
    {
        // SQLite fallback for local development — no SQL Server needed
        var dbPath = Path.Combine(builder.Environment.ContentRootPath, "starlog-dev.db");
        builder.Services.AddDbContext<StarLogDbContext>(options =>
            options.UseSqlite($"Data Source={dbPath}"));
    }
    else
    {
        builder.Services.AddDbContext<StarLogDbContext>(options =>
            options.UseSqlServer(
                connectionString,
                sqlOptions => sqlOptions.EnableRetryOnFailure()));
    }

    // Authentication — SWA built-in auth (prod) or Dev handler (local)
    builder.Services.AddSwaAuthentication(builder.Environment);

    // Authorization — role-based policies: RequireResource, RequireManager, RequireAdmin
    builder.Services.AddStarLogAuthorization(builder.Environment);

    // -------------------------------------------------------------------
    // Graph API — Microsoft Graph SDK with DefaultAzureCredential
    // -------------------------------------------------------------------
    builder.Services.Configure<GraphSettings>(builder.Configuration.GetSection(GraphSettings.SectionName));

    var graphSettings = builder.Configuration.GetSection(GraphSettings.SectionName).Get<GraphSettings>();
    if (!string.IsNullOrEmpty(graphSettings?.TenantId) && !string.IsNullOrEmpty(graphSettings?.ClientId) && !string.IsNullOrEmpty(graphSettings?.ClientSecret))
    {
        var credential = new ClientSecretCredential(
            graphSettings.TenantId,
            graphSettings.ClientId,
            graphSettings.ClientSecret);
        builder.Services.AddSingleton(_ => new GraphServiceClient(credential, new[] { "https://graph.microsoft.com/.default" }));
    }
    else if (!builder.Environment.IsDevelopment())
    {
        // Production with managed identity
        builder.Services.AddSingleton(_ => new GraphServiceClient(new DefaultAzureCredential()));
    }
    // In Development without Graph credentials, GraphServiceClient is not registered.
    // Services that depend on it will need to handle its absence gracefully.

    // -------------------------------------------------------------------
    // DI Registrations
    // -------------------------------------------------------------------
    builder.Services.AddScoped<IUserRepository, UserRepository>();
    builder.Services.AddScoped<IUserService, UserService>();
    builder.Services.AddScoped<IAdSyncService, AdSyncService>();
    builder.Services.AddScoped<IProjectRepository, ProjectRepository>();
    builder.Services.AddScoped<IProjectService, ProjectService>();
    builder.Services.AddScoped<ITaskItemRepository, TaskItemRepository>();
    builder.Services.AddScoped<ITaskItemService, TaskItemService>();
    builder.Services.AddScoped<ITimeEntryRepository, TimeEntryRepository>();
    builder.Services.AddScoped<IUserTaskPreferenceRepository, UserTaskPreferenceRepository>();
    builder.Services.AddScoped<ITimeEntryService, TimeEntryService>();
    builder.Services.AddScoped<IReportRepository, ReportRepository>();
    builder.Services.AddScoped<IReportService, ReportService>();
    builder.Services.AddScoped<IExportService, ExportService>();
    builder.Services.AddScoped<IDashboardService, DashboardService>();
    builder.Services.AddScoped<ISettingsRepository, SettingsRepository>();
    builder.Services.AddScoped<ISettingsService, SettingsService>();
    // -------------------------------------------------------------------

    var app = builder.Build();

    // Auto-migrate and seed in Development (creates SQLite DB on first run)
    if (app.Environment.IsDevelopment())
    {
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<StarLogDbContext>();
        db.Database.EnsureCreated();

        // Seed the dev user so controller lookups by EntraObjectId succeed
        var devObjectId = "00000000-0000-0000-0000-000000000001";
        if (!db.Users.Any(u => u.EntraObjectId == devObjectId))
        {
            db.Users.Add(new StarLog.Api.Models.User
            {
                EntraObjectId = devObjectId,
                Email = "dev@localhost",
                DisplayName = "Dev User",
                ResourceType = StarLog.Api.Models.Enums.ResourceType.FTE,
                Role = StarLog.Api.Models.Enums.UserRole.Admin,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
            db.SaveChanges();
        }

        // Seed demo data (projects, tasks, team members, time entries) for local testing
        DemoSeed.SeedDemoData(db);
    }

    // Correlation ID — reads X-Correlation-Id or generates new GUID, pushes to Serilog LogContext
    app.UseMiddleware<CorrelationIdMiddleware>();

    // Global exception handler — returns generic error with correlation ID, logs details (SC12)
    app.UseMiddleware<GlobalExceptionHandlerMiddleware>();

    // Serilog request logging
    app.UseSerilogRequestLogging();

    // Swagger — dev only for UI, JSON endpoint always available
    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "StarLog API v1"));
    }

    if (!app.Environment.IsDevelopment())
    {
        app.UseHttpsRedirection();
    }
    app.UseCors();

    app.UseAuthentication();
    app.UseAuthorization();

    app.MapControllers();
    app.MapHealthChecks("/api/health");

    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "Application terminated unexpectedly");
}
finally
{
    Log.CloseAndFlush();
}

// Required for WebApplicationFactory integration tests
public partial class Program { }

static class DemoSeed
{
    public static void SeedDemoData(StarLog.Api.Data.StarLogDbContext db)
    {
        // Skip if projects already exist (already seeded)
        if (db.Set<StarLog.Api.Models.Project>().Any()) return;

        var now = DateTime.UtcNow;

        // --- Projects ---
        var projects = new[]
        {
            new StarLog.Api.Models.Project { Name = "StarLog", IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.Project { Name = "SAP S/4HANA Migration", IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.Project { Name = "Fabric Data Platform", IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.Project { Name = "Mobile App Refresh", IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.Project { Name = "Legacy Decommission", IsActive = false, CreatedAt = now, UpdatedAt = now },
        };
        db.Set<StarLog.Api.Models.Project>().AddRange(projects);
        db.SaveChanges();

        // --- Project Tasks ---
        var projectTasks = new[]
        {
            new StarLog.Api.Models.TaskItem { Name = "Development", ProjectId = projects[0].Id, Category = StarLog.Api.Models.Enums.TaskCategory.Project, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.TaskItem { Name = "Code Review", ProjectId = projects[0].Id, Category = StarLog.Api.Models.Enums.TaskCategory.Project, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.TaskItem { Name = "Testing", ProjectId = projects[0].Id, Category = StarLog.Api.Models.Enums.TaskCategory.Project, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.TaskItem { Name = "Requirements", ProjectId = projects[1].Id, Category = StarLog.Api.Models.Enums.TaskCategory.Project, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.TaskItem { Name = "Data Migration", ProjectId = projects[1].Id, Category = StarLog.Api.Models.Enums.TaskCategory.Project, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.TaskItem { Name = "Pipeline Build", ProjectId = projects[2].Id, Category = StarLog.Api.Models.Enums.TaskCategory.Project, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.TaskItem { Name = "Data Modeling", ProjectId = projects[2].Id, Category = StarLog.Api.Models.Enums.TaskCategory.Project, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.TaskItem { Name = "UI Design", ProjectId = projects[3].Id, Category = StarLog.Api.Models.Enums.TaskCategory.Project, IsActive = true, CreatedAt = now, UpdatedAt = now },
            new StarLog.Api.Models.TaskItem { Name = "API Integration", ProjectId = projects[3].Id, Category = StarLog.Api.Models.Enums.TaskCategory.Project, IsActive = true, CreatedAt = now, UpdatedAt = now },
        };
        db.Set<StarLog.Api.Models.TaskItem>().AddRange(projectTasks);
        db.SaveChanges();

        // --- Additional team members ---
        var devUser = db.Users.First(u => u.EntraObjectId == "00000000-0000-0000-0000-000000000001");

        var manager = new StarLog.Api.Models.User
        {
            EntraObjectId = "00000000-0000-0000-0000-000000000002",
            Email = "manager@localhost",
            DisplayName = "Sarah Johnson",
            ResourceType = StarLog.Api.Models.Enums.ResourceType.FTE,
            Role = StarLog.Api.Models.Enums.UserRole.Manager,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now
        };
        db.Users.Add(manager);
        db.SaveChanges();

        devUser.ManagerId = manager.Id;

        var resource1 = new StarLog.Api.Models.User
        {
            EntraObjectId = "00000000-0000-0000-0000-000000000003",
            Email = "jdoe@seaboardfoods.com",
            DisplayName = "John Doe",
            ResourceType = StarLog.Api.Models.Enums.ResourceType.FTE,
            Role = StarLog.Api.Models.Enums.UserRole.Resource,
            ManagerId = manager.Id,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now
        };
        var resource2 = new StarLog.Api.Models.User
        {
            EntraObjectId = "00000000-0000-0000-0000-000000000004",
            Email = "asmith@seaboardfoods.com",
            DisplayName = "Alice Smith",
            ResourceType = StarLog.Api.Models.Enums.ResourceType.CNTR,
            Role = StarLog.Api.Models.Enums.UserRole.Resource,
            ManagerId = manager.Id,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now
        };
        db.Users.AddRange(resource1, resource2);
        db.SaveChanges();

        // --- Time Entries for Dev User (current week + 3 prior weeks) ---
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var daysSinceMonday = ((int)today.DayOfWeek + 6) % 7;
        var currentMonday = today.AddDays(-daysSinceMonday);

        var ptoTaskId = db.Set<StarLog.Api.Models.TaskItem>().First(t => t.Name == "PTO (EMPL)").Id;
        var meetingsTaskId = db.Set<StarLog.Api.Models.TaskItem>().First(t => t.Name == "ME").Id;

        var weekConfigs = new[]
        {
            new { Offset = 0, Status = StarLog.Api.Models.Enums.TimeEntryStatus.Draft },
            new { Offset = -7, Status = StarLog.Api.Models.Enums.TimeEntryStatus.Approved },
            new { Offset = -14, Status = StarLog.Api.Models.Enums.TimeEntryStatus.Approved },
            new { Offset = -21, Status = StarLog.Api.Models.Enums.TimeEntryStatus.Approved },
        };

        foreach (var wc in weekConfigs)
        {
            var weekStart = currentMonday.AddDays(wc.Offset);
            var isCurrent = wc.Offset == 0;

            var lines = new List<StarLog.Api.Models.TimeEntryLine>
            {
                new() { ProjectId = projects[0].Id, TaskId = projectTasks[0].Id, Monday = isCurrent ? 6 : 8, Tuesday = isCurrent ? 7 : 8, Wednesday = isCurrent ? 8 : 7, Thursday = isCurrent ? 4 : 8, Friday = isCurrent ? 0 : 4, Notes = "StarLog development", CreatedAt = now, UpdatedAt = now },
                new() { ProjectId = projects[1].Id, TaskId = projectTasks[3].Id, Monday = 1, Tuesday = isCurrent ? 0 : 1, Wednesday = 0, Thursday = isCurrent ? 2 : 1, Friday = isCurrent ? 0 : 2, Notes = "SAP requirements", CreatedAt = now, UpdatedAt = now },
                new() { ProjectId = projects[2].Id, TaskId = projectTasks[5].Id, Monday = 0, Tuesday = isCurrent ? 1 : 0, Wednesday = isCurrent ? 0 : 1, Thursday = isCurrent ? 1 : 0, Friday = isCurrent ? 0 : 2, Notes = "Fabric pipeline work", CreatedAt = now, UpdatedAt = now },
                new() { ProjectId = null, TaskId = meetingsTaskId, Monday = 1, Tuesday = 0.5m, Wednesday = 1, Thursday = 0.5m, Friday = isCurrent ? 0 : 0.5m, Notes = "Team meetings", CreatedAt = now, UpdatedAt = now },
            };

            if (wc.Offset == -14)
            {
                lines.Add(new StarLog.Api.Models.TimeEntryLine { ProjectId = null, TaskId = ptoTaskId, Monday = 0, Tuesday = 0, Wednesday = 0, Thursday = 0, Friday = 8, Notes = "PTO Friday", CreatedAt = now, UpdatedAt = now });
            }

            var totalHours = lines.Sum(l => l.Monday + l.Tuesday + l.Wednesday + l.Thursday + l.Friday);

            db.Set<StarLog.Api.Models.TimeEntry>().Add(new StarLog.Api.Models.TimeEntry
            {
                UserId = devUser.Id,
                WeekStartDate = weekStart,
                Status = wc.Status,
                TotalHours = totalHours,
                SubmittedAt = wc.Status != StarLog.Api.Models.Enums.TimeEntryStatus.Draft ? now : null,
                ApprovedById = wc.Status == StarLog.Api.Models.Enums.TimeEntryStatus.Approved ? manager.Id : null,
                ApprovedAt = wc.Status == StarLog.Api.Models.Enums.TimeEntryStatus.Approved ? now : null,
                CreatedAt = now,
                UpdatedAt = now,
                Lines = lines
            });
        }

        // --- Time entries for team members (for manager dashboard) ---
        var teamLines1 = new List<StarLog.Api.Models.TimeEntryLine>
        {
            new() { ProjectId = projects[0].Id, TaskId = projectTasks[2].Id, Monday = 8, Tuesday = 8, Wednesday = 8, Thursday = 8, Friday = 8, Notes = "Testing StarLog", CreatedAt = now, UpdatedAt = now },
            new() { ProjectId = null, TaskId = meetingsTaskId, Monday = 0.5m, Tuesday = 0.5m, Wednesday = 0.5m, Thursday = 0.5m, Friday = 0.5m, CreatedAt = now, UpdatedAt = now },
        };
        db.Set<StarLog.Api.Models.TimeEntry>().Add(new StarLog.Api.Models.TimeEntry
        {
            UserId = resource1.Id,
            WeekStartDate = currentMonday,
            Status = StarLog.Api.Models.Enums.TimeEntryStatus.Submitted,
            TotalHours = teamLines1.Sum(l => l.Monday + l.Tuesday + l.Wednesday + l.Thursday + l.Friday),
            SubmittedAt = now,
            CreatedAt = now,
            UpdatedAt = now,
            Lines = teamLines1
        });

        var teamLines2 = new List<StarLog.Api.Models.TimeEntryLine>
        {
            new() { ProjectId = projects[2].Id, TaskId = projectTasks[6].Id, Monday = 8, Tuesday = 8, Wednesday = 8, Thursday = 8, Friday = 8, Notes = "Data modeling", CreatedAt = now, UpdatedAt = now },
        };
        db.Set<StarLog.Api.Models.TimeEntry>().Add(new StarLog.Api.Models.TimeEntry
        {
            UserId = resource2.Id,
            WeekStartDate = currentMonday,
            Status = StarLog.Api.Models.Enums.TimeEntryStatus.Draft,
            TotalHours = teamLines2.Sum(l => l.Monday + l.Tuesday + l.Wednesday + l.Thursday + l.Friday),
            CreatedAt = now,
            UpdatedAt = now,
            Lines = teamLines2
        });

        db.SaveChanges();
    }
}
