using FluentValidation;
using FluentValidation.AspNetCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi.Models;
using ProjectIssueTracker.Api.Authentication;
using ProjectIssueTracker.Core;
using ProjectIssueTracker.Infrastructure;
using ProjectIssueTracker.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

// Swagger / OpenAPI
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Project Issue Tracker API",
        Version = "v1"
    });
});

// FluentValidation
builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddValidatorsFromAssemblyContaining<CoreAssemblyMarker>();

// Application Insights
builder.Services.AddApplicationInsightsTelemetry();

// Memory cache (needed for session service later)
builder.Services.AddMemoryCache();

// HTTP context accessor (needed for session service later)
builder.Services.AddHttpContextAccessor();

// Register Core + Infrastructure services
builder.Services.AddCoreServices();
builder.Services.AddInfrastructureServices(builder.Configuration);

// Exception handling
builder.Services.AddExceptionHandler<ProjectIssueTracker.Api.Middleware.GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

// Authentication + Authorization
builder.Services.AddSwaAuthentication();
builder.Services.AddAuthorization();

// CORS — configured from appsettings
var corsOrigins = builder.Configuration.GetValue<string>("CORS_ORIGINS") ?? string.Empty;
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        if (!string.IsNullOrEmpty(corsOrigins))
            policy.WithOrigins(corsOrigins.Split(',', StringSplitOptions.RemoveEmptyEntries))
                  .AllowAnyHeader()
                  .AllowAnyMethod()
                  .AllowCredentials();
        else
            policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
    });
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ProjectIssueTrackerDbContext>();
    await db.Database.MigrateAsync();
    if (app.Environment.IsDevelopment())
    {
        await DataSeeder.SeedAsync(db);
    }
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseExceptionHandler();
app.UseHttpsRedirection();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// Health endpoint (used by App Service health probe)
app.MapGet("/health", () => Results.Ok(new { status = "healthy", timestamp = DateTime.UtcNow }))
   .AllowAnonymous();

app.Run();

// Make Program accessible for integration test WebApplicationFactory
public partial class Program { }
