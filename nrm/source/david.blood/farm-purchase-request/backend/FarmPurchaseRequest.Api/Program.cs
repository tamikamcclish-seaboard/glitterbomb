using Microsoft.AspNetCore.Authentication;
using FarmPurchaseRequest.Api;
using FarmPurchaseRequest.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// ΓöÇΓöÇ Swagger ΓöÇΓöÇ
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo
    {
        Title = "Farm Purchase Request API",
        Version = "v1",
        Description = "Internal procurement API for farm supply requests"
    });
});

// ΓöÇΓöÇ Authentication ΓöÇΓöÇ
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

// ΓöÇΓöÇ CORS (dev only ΓÇö SWA CLI handles CORS in prod) ΓöÇΓöÇ
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:4280")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// ΓöÇΓöÇ Services ΓöÇΓöÇ
var connStr = builder.Configuration.GetConnectionString("DefaultConnection") ?? "";
builder.Services.AddSingleton<ICatalogService>(new CatalogService(connStr));
builder.Services.AddSingleton<IRequestService>(new RequestService(connStr));

var app = builder.Build();

// ΓöÇΓöÇ Middleware ΓöÇΓöÇ
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Farm Purchase Request v1"));
    app.UseCors();
}

app.UseAuthentication();
app.UseAuthorization();

// ΓöÇΓöÇ Database Initialization (dev only) ΓöÇΓöÇ
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (!string.IsNullOrEmpty(connectionString))
{
    DbInitializer.Initialize(connectionString, app.Environment);
}

// Mock SWA /.auth/me endpoint (dev only)
if (app.Environment.IsDevelopment())
{
    app.MapGet("/.auth/me", () => Results.Ok(new
    {
        clientPrincipal = new
        {
            identityProvider = "aad",
            userId = "dev-user-001",
            userDetails = "dev@localhost",
            userRoles = new[] { "anonymous", "authenticated", "FarmManager", "Procurement" },
            claims = new[]
            {
                new { typ = "name", val = "Dev User" },
                new { typ = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress", val = "dev@localhost" },
            }
        }
    })).AllowAnonymous();
}

// ΓöÇΓöÇ Health Check ΓöÇΓöÇ
app.MapGet("/api/health", () => Results.Ok(new { status = "healthy", timestamp = DateTime.UtcNow }))
    .WithName("HealthCheck")
    .WithTags("Health")
    .AllowAnonymous();

// ΓöÇΓöÇ Catalog Endpoints ΓöÇΓöÇ
app.MapGet("/api/categories", async (ICatalogService catalog) =>
{
    var categories = await catalog.GetCategoriesAsync();
    return Results.Ok(categories);
})
.WithName("GetCategories")
.WithTags("Catalog")
.RequireAuthorization();

app.MapGet("/api/items", async (ICatalogService catalog, int? category, string? search, string? farmType, string? farmSize) =>
{
    var items = await catalog.GetItemsAsync(category, search, farmType, farmSize);
    return Results.Ok(items);
})
.WithName("GetItems")
.WithTags("Catalog")
.RequireAuthorization();

app.MapGet("/api/items/{id:int}", async (ICatalogService catalog, int id) =>
{
    var item = await catalog.GetItemByIdAsync(id);
    return item is not null ? Results.Ok(item) : Results.NotFound();
})
.WithName("GetItemById")
.WithTags("Catalog")
.RequireAuthorization();

// ΓöÇΓöÇ Permissions Endpoint ΓöÇΓöÇ
app.MapGet("/api/me/permissions", (HttpContext ctx) =>
{
    var user = ctx.User;
    if (user.Identity?.IsAuthenticated != true)
        return Results.Unauthorized();

    var roles = user.Claims
        .Where(c => c.Type == System.Security.Claims.ClaimTypes.Role)
        .Select(c => c.Value)
        .ToList();

    // Determine primary role and permissions
    string role;
    string[] permissions;

    if (roles.Contains("Procurement"))
    {
        role = "Procurement";
        permissions = ["read", "manage_catalog", "manage_requests", "*"];
    }
    else if (roles.Contains("FarmManager"))
    {
        role = "FarmManager";
        permissions = ["read", "submit_request"];
    }
    else
    {
        role = "viewer";
        permissions = ["read"];
    }

    return Results.Ok(new { role, permissions });
})
.WithName("GetMyPermissions")
.WithTags("Auth")
.RequireAuthorization();

// ΓöÇΓöÇ Request Endpoints ΓöÇΓöÇ
app.MapPost("/api/requests", async (IRequestService requestService, HttpContext ctx, FarmPurchaseRequest.Api.Models.SubmitRequestDto dto) =>
{
    var user = ctx.User;
    var submitterId = user.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? "";
    var submitterName = user.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value
        ?? user.FindFirst("name")?.Value ?? "Unknown";
    var submitterEmail = user.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value
        ?? user.FindFirst("preferred_username")?.Value ?? "";

    if (dto.Items == null || dto.Items.Count == 0)
        return Results.BadRequest(new { error = "At least one item is required." });

    foreach (var item in dto.Items)
    {
        if (item.ItemId <= 0 || item.Quantity <= 0)
            return Results.BadRequest(new { error = "Each item must have a valid itemId and quantity > 0." });
    }

    var requestId = await requestService.SubmitRequestAsync(submitterId, submitterName, submitterEmail, dto.Items);
    return Results.Created($"/api/requests/{requestId}", new { id = requestId });
})
.WithName("SubmitRequest")
.WithTags("Requests")
.RequireAuthorization();

// ΓöÇΓöÇ Admin Catalog Endpoints (Procurement role only) ΓöÇΓöÇ
app.MapGet("/api/admin/items", async (ICatalogService catalog, HttpContext ctx) =>
{
    if (!ctx.User.IsInRole("Procurement"))
        return Results.Forbid();
    var items = await catalog.GetAllItemsAsync();
    return Results.Ok(items);
})
.WithName("AdminGetItems")
.WithTags("Admin - Catalog")
.RequireAuthorization();

app.MapPost("/api/admin/items", async (ICatalogService catalog, HttpContext ctx, FarmPurchaseRequest.Api.Models.CreateItemDto dto) =>
{
    if (!ctx.User.IsInRole("Procurement"))
        return Results.Forbid();

    if (string.IsNullOrWhiteSpace(dto.Name))
        return Results.BadRequest(new { error = "Name is required." });
    if (dto.CategoryId <= 0)
        return Results.BadRequest(new { error = "A valid category is required." });

    var item = await catalog.CreateItemAsync(dto);
    return Results.Created($"/api/items/{item.Id}", item);
})
.WithName("AdminCreateItem")
.WithTags("Admin - Catalog")
.RequireAuthorization();

app.MapPut("/api/admin/items/{id:int}", async (ICatalogService catalog, HttpContext ctx, int id, FarmPurchaseRequest.Api.Models.UpdateItemDto dto) =>
{
    if (!ctx.User.IsInRole("Procurement"))
        return Results.Forbid();

    if (string.IsNullOrWhiteSpace(dto.Name))
        return Results.BadRequest(new { error = "Name is required." });
    if (dto.CategoryId <= 0)
        return Results.BadRequest(new { error = "A valid category is required." });

    var item = await catalog.UpdateItemAsync(id, dto);
    return item is not null ? Results.Ok(item) : Results.NotFound();
})
.WithName("AdminUpdateItem")
.WithTags("Admin - Catalog")
.RequireAuthorization();

app.MapPatch("/api/admin/items/{id:int}/active", async (ICatalogService catalog, HttpContext ctx, int id, FarmPurchaseRequest.Api.Models.ToggleActiveDto dto) =>
{
    if (!ctx.User.IsInRole("Procurement"))
        return Results.Forbid();

    var success = await catalog.ToggleActiveAsync(id, dto.IsActive);
    return success ? Results.NoContent() : Results.NotFound();
})
.WithName("AdminToggleItemActive")
.WithTags("Admin - Catalog")
.RequireAuthorization();

// ΓöÇΓöÇ Admin Request Endpoints (Procurement role only) ΓöÇΓöÇ
app.MapGet("/api/admin/requests", async (IRequestService requestService, HttpContext ctx) =>
{
    if (!ctx.User.IsInRole("Procurement"))
        return Results.Forbid();
    var requests = await requestService.GetAllRequestsAsync();
    return Results.Ok(requests);
})
.WithName("AdminGetRequests")
.WithTags("Admin - Requests")
.RequireAuthorization();

app.MapPatch("/api/admin/requests/{id:int}/received", async (IRequestService requestService, HttpContext ctx, int id) =>
{
    if (!ctx.User.IsInRole("Procurement"))
        return Results.Forbid();
    var success = await requestService.MarkReceivedAsync(id);
    return success ? Results.NoContent() : Results.NotFound();
})
.WithName("AdminMarkReceived")
.WithTags("Admin - Requests")
.RequireAuthorization();

app.Run();

public partial class Program { }
