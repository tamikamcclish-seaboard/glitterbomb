using FreightRateAnalysis.DataAccess.Interfaces;
using FreightRateAnalysis.DataAccess.Mock;
using FreightRateAnalysis.Api.Endpoints;
using FreightRateAnalysis.Services;
using Microsoft.Extensions.Caching.Memory;

var builder = WebApplication.CreateBuilder(args);

// ── Phase 1 — Mock repositories (Phase 2: swap to FabricSql implementations) ─────
builder.Services.AddScoped<ICustomerRepository, MockCustomerRepository>();
builder.Services.AddScoped<ILaneRepository, MockLaneRepository>();
builder.Services.AddScoped<IAccessorialRepository, MockAccessorialRepository>();
builder.Services.AddScoped<IModelSettingsRepository, MockModelSettingsRepository>();
builder.Services.AddScoped<IModelRunRepository, MockModelRunRepository>();
builder.Services.AddScoped<ILumperRepository, MockLumperRepository>();
builder.Services.AddScoped<IUserRepository, MockUserRepository>();

// ── Application services ──────────────────────────────────────────────────────
builder.Services.AddScoped<LaneRpmService>();
builder.Services.AddScoped<AccService>();
builder.Services.AddScoped<RateCardService>();
builder.Services.AddScoped<ModelSettingsService>();

// ── OpenAPI / Swagger ─────────────────────────────────────────────────────────
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo
    {
        Title = "Freight Rate Analysis API",
        Version = "v1",
        Description = "Server-side rate calculation engine, EIA diesel price proxy, and admin management."
    });
});

// ── In-memory cache (EIA price data, 1-hour TTL) ──────────────────────────────
builder.Services.AddMemoryCache();

// ── CORS ──────────────────────────────────────────────────────────────────────
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? Array.Empty<string>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("SwaOrigin", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// ── Build ─────────────────────────────────────────────────────────────────────
var app = builder.Build();

// ── Middleware pipeline ───────────────────────────────────────────────────────
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Freight Rate Analysis v1"));
}

app.UseHttpsRedirection();
app.UseCors("SwaOrigin");

// ── Endpoints ─────────────────────────────────────────────────────────────────
app.MapGet("/health", () => Results.Ok(new { status = "healthy" }))
   .WithName("HealthCheck")
   .WithTags("Health")
   .Produces(StatusCodes.Status200OK);
app.MapHomeEndpoints();
app.MapRateLookupEndpoints();
app.MapAdminEndpoints();
app.Run();

// Required to make the implicit Program class accessible to WebApplicationFactory in integration tests
public partial class Program { }
