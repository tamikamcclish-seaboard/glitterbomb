using System.Threading.RateLimiting;
using GuymonVisitorApi;
using GuymonVisitorApi.Data;
using GuymonVisitorApi.Models;
using GuymonVisitorApi.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// ── Swagger ──
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo
    {
        Title = "Guymon Visitor API",
        Version = "v1",
        Description = "Backend API for the Guymon Visitor Sign-In Kiosk"
    });
});

// ── CORS ──
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
            ?? new[] { "http://localhost:4280", "http://localhost:5173" };

        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// ── Rate Limiting ──
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("kiosk", limiter =>
    {
        limiter.PermitLimit = 10;
        limiter.Window = TimeSpan.FromMinutes(1);
        limiter.QueueLimit = 0;
    });
});

// ── Database ──
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddDbContext<AppDbContext>(options =>
        options.UseInMemoryDatabase("GuymonVisitorDev"));
}
else
{
    var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
    builder.Services.AddDbContext<AppDbContext>(options =>
        options.UseMySql(connectionString, new MySqlServerVersion(new Version(8, 0, 0))));
}

// ── Authentication ──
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

// ── Authorization ──
builder.Services.AddAuthorization();

// ── Health Checks ──
builder.Services.AddHealthChecks();

// ── Application Services ──
builder.Services.AddScoped<IVisitorService, VisitorService>();
builder.Services.AddScoped<IContactService, ContactService>();
builder.Services.AddScoped<INotificationService, NotificationService>();

var app = builder.Build();

// ── Seed InMemory Database ──
if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
}

// ── Middleware Pipeline ──
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Guymon Visitor API v1"));
}

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

// ── Endpoints ──
app.MapGet("/api/health", async (AppDbContext db) =>
{
    try
    {
        var providerName = db.Database.ProviderName ?? "null";
        if (providerName.Contains("InMemory", StringComparison.OrdinalIgnoreCase))
        {
            return Results.Text($"Healthy|{providerName}");
        }
        await db.Database.CanConnectAsync();
        return Results.Text($"Healthy|{providerName}");
    }
    catch (Exception ex)
    {
        var providerName = db.Database.ProviderName ?? "null";
        return Results.Text($"ERR|{providerName}|{ex.GetType().Name}|{ex.Message}");
    }
}).AllowAnonymous();

// ── Visitor Endpoints ──

// POST /api/visitors — kiosk sign-in (anonymous, rate-limited)
app.MapPost("/api/visitors", async (VisitorCreateRequest request, IVisitorService svc) =>
{
    var result = await svc.CreateAsync(request);
    return Results.Created($"/api/visitors/{result.Id}", result);
}).AllowAnonymous().RequireRateLimiting("kiosk");

// GET /api/visitors/today — today's log (receptionist+admin)
app.MapGet("/api/visitors/today", async (string? search, IVisitorService svc) =>
{
    var results = await svc.GetTodayAsync(search);
    return Results.Ok(results);
}).RequireAuthorization(policy => policy.RequireRole("Receptionist", "Admin"));

// GET /api/visitors — historical search (admin)
app.MapGet("/api/visitors", async (
    DateOnly? from, DateOnly? to, string? search,
    int? purposeId, int? hostContactId,
    int page, int pageSize,
    IVisitorService svc) =>
{
    if (page < 1) page = 1;
    if (pageSize < 1 || pageSize > 100) pageSize = 25;
    var results = await svc.SearchAsync(from, to, search, purposeId, hostContactId, page, pageSize);
    return Results.Ok(results);
}).RequireAuthorization(policy => policy.RequireRole("Admin"));

// GET /api/visitors/export — CSV download (admin)
app.MapGet("/api/visitors/export", async (
    DateOnly? from, DateOnly? to, string? search,
    int? purposeId, int? hostContactId,
    IVisitorService svc) =>
{
    var csv = await svc.ExportCsvAsync(from, to, search, purposeId, hostContactId);
    return Results.Text(csv, "text/csv");
}).RequireAuthorization(policy => policy.RequireRole("Admin"));

// ── Contact Endpoints ──

// GET /api/contacts/active — for kiosk dropdown (anonymous)
app.MapGet("/api/contacts/active", async (IContactService svc) =>
{
    var results = await svc.GetActiveAsync();
    return Results.Ok(results);
}).AllowAnonymous();

// GET /api/contacts — all contacts (admin)
app.MapGet("/api/contacts", async (IContactService svc) =>
{
    var results = await svc.GetAllAsync();
    return Results.Ok(results);
}).RequireAuthorization(policy => policy.RequireRole("Admin"));

// POST /api/contacts — create contact (admin)
app.MapPost("/api/contacts", async (ContactCreateRequest request, IContactService svc) =>
{
    try
    {
        var result = await svc.CreateAsync(request);
        return Results.Created($"/api/contacts/{result.Id}", result);
    }
    catch (InvalidOperationException ex)
    {
        return Results.Conflict(new { error = ex.Message });
    }
}).RequireAuthorization(policy => policy.RequireRole("Admin"));

// PUT /api/contacts/{id} — update contact (admin)
app.MapPut("/api/contacts/{id}", async (int id, ContactUpdateRequest request, IContactService svc) =>
{
    try
    {
        var result = await svc.UpdateAsync(id, request);
        return result is null ? Results.NotFound() : Results.Ok(result);
    }
    catch (InvalidOperationException ex)
    {
        return Results.Conflict(new { error = ex.Message });
    }
}).RequireAuthorization(policy => policy.RequireRole("Admin"));

// PATCH /api/contacts/{id}/status — toggle active (admin)
app.MapPatch("/api/contacts/{id}/status", async (int id, IContactService svc) =>
{
    var result = await svc.ToggleStatusAsync(id);
    return result is null ? Results.NotFound() : Results.Ok(result);
}).RequireAuthorization(policy => policy.RequireRole("Admin"));

// ── Purpose Endpoints ──

// GET /api/purposes — purposes list (anonymous)
app.MapGet("/api/purposes", async (AppDbContext db) =>
{
    var purposes = await db.Purposes
        .OrderBy(p => p.Name)
        .Select(p => new PurposeResponse { Id = p.Id, Name = p.Name })
        .ToListAsync();
    return Results.Ok(purposes);
}).AllowAnonymous();

app.Run();
