using DamcoDocTracker.Api;
using DamcoDocTracker.Api.Repositories;
using DamcoDocTracker.Api.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// --- Serilog structured logging ---
builder.Host.UseSerilog((context, loggerConfig) =>
{
    loggerConfig.ReadFrom.Configuration(context.Configuration);
});

// --- Authentication ---
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddAuthentication("Dev")
        .AddScheme<AuthenticationSchemeOptions, DevAuthHandler>("Dev", null);
}
else
{
    builder.Services.AddAuthentication("SwaAuth")
        .AddScheme<AuthenticationSchemeOptions, SwaAuthHandler>("SwaAuth", null);
}
builder.Services.AddAuthorization();

// --- Authorization (stub) ---
builder.Services.AddSingleton<IAuthorizationProvider, StubAuthorizationProvider>();

// --- Controllers ---
builder.Services.AddControllers();

// --- Services ---
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo
    {
        Title = "Damco Document Tracker API",
        Version = "v1",
        Description = "REST API for tracking Damco shipping documents"
    });
});

builder.Services.AddHealthChecks();

// --- CORS ---
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? [];

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// --- SQL Server DbContext ---
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<DamcoDocTracker.Api.Data.AppDbContext>(options =>
{
    if (!string.IsNullOrEmpty(connectionString))
    {
        options.UseSqlServer(connectionString);
    }
});

// --- DI registrations ---
builder.Services.AddScoped<IDocumentRepository, DocumentRepository>();
builder.Services.AddScoped<ICommentRepository, CommentRepository>();
builder.Services.AddScoped<IDocumentService, DocumentService>();
builder.Services.AddScoped<ICommentService, CommentService>();
builder.Services.AddScoped<IReportService, ReportService>();

var app = builder.Build();

// --- Middleware pipeline ---
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Damco Document Tracker v1"));
}

app.UseHttpsRedirection();
app.UseCors();
app.UseSerilogRequestLogging();
app.UseAuthentication();
app.UseAuthorization();

// --- Endpoints ---
app.MapControllers();

var api = app.MapGroup("/api");

api.MapHealthChecks("/health");

app.Run();

public partial class Program { }
