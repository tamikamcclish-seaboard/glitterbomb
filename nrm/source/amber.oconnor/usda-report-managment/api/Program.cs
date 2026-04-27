using FluentValidation;
using Microsoft.EntityFrameworkCore;
using UsdaReportManagement.Api;
using UsdaReportManagement.Api.Auth;
using UsdaReportManagement.Api.Data;
using UsdaReportManagement.Api.Endpoints;
using UsdaReportManagement.Api.Services;
using UsdaReportManagement.Api.Models;

var builder = WebApplication.CreateBuilder(args);

// ── CORS — reads from config, never AllowAnyOrigin ──────────────────────────
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? Array.Empty<string>();

builder.Services.AddCors(options =>
    options.AddPolicy("AllowedOrigins", policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials()));

// ── Swagger / OpenAPI ────────────────────────────────────────────────────────
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// ── EF Core — SQL Server ─────────────────────────────────────────────────────
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("Default")));

// ── Application services ─────────────────────────────────────────────────────
builder.Services.AddScoped<IReportService, ReportService>();

// ── Fabric Service — use live service when config is present, stub otherwise ─
var fabricWorkspaceId = builder.Configuration["Fabric:FabricWorkspaceId"];
var fabricNotebookId = builder.Configuration["Fabric:FabricNotebookId"];
var fabricLakehouseId = builder.Configuration["Fabric:FabricLakehouseId"];

if (!string.IsNullOrEmpty(fabricWorkspaceId) && !string.IsNullOrEmpty(fabricNotebookId))
{
    builder.Services.AddHttpClient<IFabricService, FabricService>((sp, client) =>
    {
        client.Timeout = TimeSpan.FromSeconds(30);
    })
    .ConfigureHttpClient((sp, client) => { })
    .AddTypedClient<IFabricService>((httpClient, sp) =>
    {
        var logger = sp.GetRequiredService<ILogger<FabricService>>();
        return new FabricService(httpClient, logger, fabricWorkspaceId, fabricNotebookId, fabricLakehouseId ?? "");
    });
}
else
{
    builder.Services.AddScoped<IFabricService, FabricServiceStub>();
}

// ── FluentValidation ─────────────────────────────────────────────────────────
builder.Services.AddValidatorsFromAssemblyContaining<Program>();

// ── Authentication / Authorization ───────────────────────────────────────────
// Auth is handled via SwaAuthMiddleware (X-MS-CLIENT-PRINCIPAL header).
// AddAuthentication + AddAuthorization are required for UseAuthentication/UseAuthorization pipeline.
builder.Services.AddAuthentication();
builder.Services.AddAuthorization();

// ── Application Insights ─────────────────────────────────────────────────────
builder.Services.AddApplicationInsightsTelemetry();

var app = builder.Build();

// ── Seed dev database ──────────────────────────────────────
if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (!db.UsdaReports.Any())
    {
        var seedReports = new[]
        {
            new UsdaReport { ReportId = Guid.NewGuid(), ReportName = "5 Area Daily Weighted Average Direct Slaughter Cattle", ReportProgram = "MPR", UsdaCategory = "Cattle", SourceUrl = "https://www.ams.usda.gov/mnreports/ams_2466.htm", Frequency = "Weekly", DataStartDate = new DateOnly(2001, 4, 2), Status = "Active", AddedDate = DateTimeOffset.UtcNow, AddedByUpn = "dev@localhost", AddedByDisplayName = "Dev User", SlugId = "LM_CT150", SlugNumber = "2466" },
            new UsdaReport { ReportId = Guid.NewGuid(), ReportName = "Direct Cow and Bull", ReportProgram = "MPR", UsdaCategory = "Cattle", SourceUrl = "https://www.ams.usda.gov/mnreports/ams_2467.htm", Frequency = "Daily", DataStartDate = new DateOnly(2001, 4, 2), Status = "Active", AddedDate = DateTimeOffset.UtcNow, AddedByUpn = "dev@localhost", AddedByDisplayName = "Dev User", SlugId = "LM_CT169", SlugNumber = "2467" },
            new UsdaReport { ReportId = Guid.NewGuid(), ReportName = "National/Regional Daily Boneless Processing Beef", ReportProgram = "MPR", UsdaCategory = "Beef", SourceUrl = "https://www.ams.usda.gov/mnreports/ams_2451.htm", Frequency = "Weekly", DataStartDate = new DateOnly(2001, 4, 2), Status = "Active", AddedDate = DateTimeOffset.UtcNow, AddedByUpn = "dev@localhost", AddedByDisplayName = "Dev User", SlugId = "LM_XB403", SlugNumber = "2451" },
            new UsdaReport { ReportId = Guid.NewGuid(), ReportName = "Weekly National Carlot Meat Report", ReportProgram = "MPR", UsdaCategory = "Beef", SourceUrl = "https://www.ams.usda.gov/mnreports/ams_2463.htm", Frequency = "Daily", DataStartDate = new DateOnly(2002, 4, 1), Status = "Active", AddedDate = DateTimeOffset.UtcNow, AddedByUpn = "dev@localhost", AddedByDisplayName = "Dev User", SlugId = "LM_XB451", SlugNumber = "2463" },
            new UsdaReport { ReportId = Guid.NewGuid(), ReportName = "National Weekly Boxed Beef Cutout and Boxed Beef Cuts", ReportProgram = "MPR", UsdaCategory = "Beef", SourceUrl = "https://www.ams.usda.gov/mnreports/ams_2461.htm", Frequency = "Daily", DataStartDate = new DateOnly(2004, 1, 5), Status = "Active", AddedDate = DateTimeOffset.UtcNow, AddedByUpn = "dev@localhost", AddedByDisplayName = "Dev User", SlugId = "LM_XB459", SlugNumber = "2461" },
        };
        db.UsdaReports.AddRange(seedReports);
        db.SaveChanges();
    }
}

// ── Middleware pipeline ───────────────────────────────────────────────────────
// Global exception handler MUST be first — catches all downstream exceptions.
app.UseMiddleware<GlobalExceptionMiddleware>();

app.UseHttpsRedirection();
app.UseCors("AllowedOrigins");

// Development: inject mock identity before SwaAuthMiddleware reads the header.
if (app.Environment.IsDevelopment())
{
    app.UseMiddleware<DevAuthMiddleware>();
}

// Parse X-MS-CLIENT-PRINCIPAL header → ClaimsPrincipal (sets HttpContext.User).
app.UseMiddleware<SwaAuthMiddleware>();

app.UseAuthentication();
app.UseAuthorization();

// ── Swagger UI (development only) ────────────────────────────────────────────
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// ── Route groups ─────────────────────────────────────────────────────────────
app.MapReportsEndpoints();
app.MapInactivationsEndpoints();

app.Run();

// Required for WebApplicationFactory<Program> in integration tests.
public partial class Program { }
