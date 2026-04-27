# .NET / C# Development Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-13  
> **Version:** 1.0

---

## Purpose

This document defines .NET and C# specific development standards at Seaboard Foods, covering project structure, naming conventions, dependency injection, async patterns, configuration, and testing. For general coding standards that apply across all languages, see [CODING-STANDARDS.md](CODING-STANDARDS.md).

### Agent Usage Note

Agents generating C# or .NET code must follow these conventions. All generated code must compile, follow the naming and structure patterns below, and include xUnit tests. Agents must also reference [SECURITY.md](SECURITY.md) for authentication and [API.md](API.md) for endpoint conventions when building ASP.NET APIs.

---

## 1. Project Structure

### Solution Organization

```
SolutionName/
├── src/
│   ├── SolutionName.Api/              # ASP.NET Web API (entry point)
│   │   ├── Controllers/               # Thin controllers — input/output only
│   │   ├── Middleware/                 # Custom middleware (auth, logging, error handling)
│   │   ├── Program.cs                 # App configuration and startup
│   │   └── appsettings.json           # Configuration (no secrets)
│   ├── SolutionName.Core/             # Business logic (services, interfaces, DTOs)
│   │   ├── Interfaces/                # Service and repository contracts
│   │   ├── Models/                    # Domain models and DTOs
│   │   ├── Services/                  # Business logic implementations
│   │   └── Exceptions/                # Custom exception types
│   ├── SolutionName.Infrastructure/   # Data access, external service clients
│   │   ├── Data/                      # DbContext, repositories, migrations
│   │   ├── Clients/                   # External API clients (M3, AS400, etc.)
│   │   └── Configuration/            # Infrastructure-specific config
│   └── SolutionName.Shared/           # Cross-cutting utilities (optional)
│       ├── Constants/
│       ├── Extensions/
│       └── Helpers/
├── tests/
│   ├── SolutionName.UnitTests/        # Unit tests (xUnit)
│   └── SolutionName.IntegrationTests/ # Integration tests
├── SolutionName.sln
└── README.md
```

### Layer Dependencies

```
Api → Core, Infrastructure
Infrastructure → Core
Core → (no project dependencies — only external NuGet packages)
```

- **Core** has no dependency on Infrastructure or Api — it defines interfaces that Infrastructure implements.
- **Api** references both Core (for service interfaces) and Infrastructure (for DI registration).
- This enables testability — Core services can be tested with mocked repositories.

---

## 2. Naming Conventions

### General Rules

| Element | Convention | Example |
|---------|-----------|---------|
| Namespace | PascalCase, matches folder structure | `Seaboard.FeedOrder.Core.Services` |
| Class | PascalCase, noun | `FeedOrderService`, `WarehouseRepository` |
| Interface | PascalCase, prefixed with `I` | `IFeedOrderService`, `IWarehouseRepository` |
| Method | PascalCase, verb | `GetOrderById`, `ValidateDeliveryDate` |
| Property | PascalCase | `CompanyNumber`, `IsActive` |
| Parameter | camelCase | `companyNumber`, `isActive` |
| Local variable | camelCase | `orderCount`, `warehouseCode` |
| Constant | PascalCase | `MaxRetryCount`, `DefaultPageSize` |
| Private field | `_camelCase` (underscore prefix) | `_orderRepository`, `_logger` |
| Enum | PascalCase (singular) | `OrderStatus`, `DeliveryType` |
| Enum member | PascalCase | `OrderStatus.Pending`, `OrderStatus.Shipped` |

### File Naming

- One class per file (except for small related types like DTOs).
- File name matches the class name: `FeedOrderService.cs`.
- Test files match the class under test: `FeedOrderServiceTests.cs`.

### Avoid

- Hungarian notation (`strName`, `intCount`).
- Abbreviations unless universally understood (`Id`, `Url`, `Http` are fine; `Mgr`, `Proc` are not).
- `Manager`, `Helper`, `Utility` as class suffixes — be specific about what the class does.

---

## 3. Coding Patterns

### Dependency Injection

All services must be injected through constructor injection — never use `new` for services.

```csharp
public class FeedOrderService : IFeedOrderService
{
    private readonly IFeedOrderRepository _repository;
    private readonly ILogger<FeedOrderService> _logger;

    public FeedOrderService(
        IFeedOrderRepository repository,
        ILogger<FeedOrderService> logger)
    {
        _repository = repository ?? throw new ArgumentNullException(nameof(repository));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }
}
```

### Service Registration

Register services in `Program.cs` using the built-in DI container:

```csharp
// Program.cs
builder.Services.AddScoped<IFeedOrderService, FeedOrderService>();
builder.Services.AddScoped<IFeedOrderRepository, FeedOrderRepository>();
builder.Services.AddSingleton<ICacheService, CacheService>();
```

| Lifetime | When to Use |
|----------|------------|
| `Transient` | Lightweight, stateless services |
| `Scoped` | Services that should live for one request (default for most services and repositories) |
| `Singleton` | Services that are thread-safe and expensive to create (caches, HTTP clients) |

### Async/Await

- All I/O-bound operations (database, HTTP, file) must be async.
- Suffix async methods with `Async`: `GetOrderByIdAsync`.
- Always use `await` — never `.Result` or `.Wait()` (causes deadlocks).
- Use `CancellationToken` for long-running operations.

```csharp
// ✅ Good
public async Task<FeedOrder> GetOrderByIdAsync(int orderId, CancellationToken ct = default)
{
    return await _repository.GetByIdAsync(orderId, ct);
}

// ❌ Bad — blocks the thread
public FeedOrder GetOrderById(int orderId)
{
    return _repository.GetByIdAsync(orderId).Result;
}
```

### Null Handling

- Use nullable reference types (`#nullable enable`).
- Prefer pattern matching for null checks.
- Use `??` and `??=` for defaults.
- Guard clause pattern for method parameters.

```csharp
// Guard clause
public async Task ProcessOrder(FeedOrder order)
{
    ArgumentNullException.ThrowIfNull(order);
    // ...
}

// Pattern matching
if (warehouse is not null)
{
    await ProcessWarehouse(warehouse);
}
```

---

## 4. Controllers

Controllers must be **thin** — they handle HTTP concerns only and delegate to services.

```csharp
[ApiController]
[Route("api/v1/[controller]")]
public class FeedOrdersController : ControllerBase
{
    private readonly IFeedOrderService _feedOrderService;
    private readonly ILogger<FeedOrdersController> _logger;

    public FeedOrdersController(
        IFeedOrderService feedOrderService,
        ILogger<FeedOrdersController> logger)
    {
        _feedOrderService = feedOrderService;
        _logger = logger;
    }

    [HttpGet("{id}")]
    [ProducesResponseType(typeof(FeedOrderDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(int id, CancellationToken ct)
    {
        var order = await _feedOrderService.GetOrderByIdAsync(id, ct);
        if (order is null)
            return NotFound();

        return Ok(order);
    }
}
```

### Rules

| Rule | Detail |
|------|--------|
| Controller size | < 150 lines (same as [ARCHITECTURE.md](ARCHITECTURE.md)) |
| No business logic | Delegate to services |
| No direct DB access | Services handle data access orchestration |
| Use `[ApiController]` | Enables automatic model validation |
| Use `[ProducesResponseType]` | Document all possible response types |
| Route versioning | `api/v1/[controller]` per [API.md](API.md) |

---

## 5. Error Handling

### Global Exception Middleware

Use middleware to catch unhandled exceptions and return the uniform error format from [API.md](API.md) §10:

```csharp
public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;

    public GlobalExceptionMiddleware(RequestDelegate next, ILogger<GlobalExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (NotFoundException ex)
        {
            _logger.LogWarning(ex, "Resource not found: {Message}", ex.Message);
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            await context.Response.WriteAsJsonAsync(new ErrorResponse("RESOURCE_NOT_FOUND", ex.Message));
        }
        catch (BusinessRuleException ex)
        {
            _logger.LogWarning(ex, "Business rule violation: {Message}", ex.Message);
            context.Response.StatusCode = StatusCodes.Status422UnprocessableEntity;
            await context.Response.WriteAsJsonAsync(new ErrorResponse("BUSINESS_RULE_VIOLATION", ex.Message));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception");
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            await context.Response.WriteAsJsonAsync(new ErrorResponse("INTERNAL_ERROR", "An unexpected error occurred."));
        }
    }
}
```

### Custom Exception Types

Define domain-specific exceptions in the Core project:

```csharp
public class NotFoundException : Exception
{
    public NotFoundException(string entityName, object id)
        : base($"{entityName} with id '{id}' was not found.") { }
}

public class BusinessRuleException : Exception
{
    public BusinessRuleException(string message) : base(message) { }
}
```

### Rules

- Never swallow exceptions silently.
- Never expose stack traces or internal details in production responses.
- Log all exceptions with sufficient context (see [CODING-STANDARDS.md](CODING-STANDARDS.md) §2).

---

## 6. Configuration

Follow [ENVIRONMENTS.md](ENVIRONMENTS.md) for the configuration hierarchy. .NET-specific patterns:

```csharp
// Program.cs — configuration binding
builder.Configuration
    .AddJsonFile("appsettings.json", optional: false)
    .AddJsonFile($"appsettings.{builder.Environment.EnvironmentName}.json", optional: true)
    .AddEnvironmentVariables();

// Strongly-typed options
builder.Services.Configure<DatabaseOptions>(
    builder.Configuration.GetSection("Database"));
```

```csharp
// Options class
public class DatabaseOptions
{
    public string Host { get; set; } = string.Empty;
    public int Port { get; set; } = 1433;
    public string DatabaseName { get; set; } = string.Empty;
}
```

### Rules

- Use strongly-typed options (`IOptions<T>`) — never read `Configuration["key"]` directly in services.
- Validate options at startup using `ValidateDataAnnotations()` or `ValidateOnStart()`.
- Secrets come from Vault or environment variables — never `appsettings.json`.

---

## 7. Testing

### Framework

- **xUnit** for all .NET testing.
- **Moq** or **NSubstitute** for mocking.
- **FluentAssertions** for readable assertions (optional but recommended).

### Test Structure

Follow the **Arrange-Act-Assert** pattern:

```csharp
public class FeedOrderServiceTests
{
    private readonly Mock<IFeedOrderRepository> _repositoryMock;
    private readonly FeedOrderService _sut; // System Under Test

    public FeedOrderServiceTests()
    {
        _repositoryMock = new Mock<IFeedOrderRepository>();
        _sut = new FeedOrderService(
            _repositoryMock.Object,
            Mock.Of<ILogger<FeedOrderService>>());
    }

    [Fact]
    public async Task GetOrderByIdAsync_WhenOrderExists_ReturnsOrder()
    {
        // Arrange
        var expectedOrder = new FeedOrder { Id = 1, CompanyNumber = "100" };
        _repositoryMock
            .Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(expectedOrder);

        // Act
        var result = await _sut.GetOrderByIdAsync(1);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("100", result.CompanyNumber);
    }

    [Fact]
    public async Task GetOrderByIdAsync_WhenOrderNotFound_ReturnsNull()
    {
        // Arrange
        _repositoryMock
            .Setup(r => r.GetByIdAsync(99, It.IsAny<CancellationToken>()))
            .ReturnsAsync((FeedOrder?)null);

        // Act
        var result = await _sut.GetOrderByIdAsync(99);

        // Assert
        Assert.Null(result);
    }
}
```

### Test Naming Convention

```
MethodName_Condition_ExpectedResult
```

Examples:
- `GetOrderByIdAsync_WhenOrderExists_ReturnsOrder`
- `ValidateDeliveryDate_WhenDateInPast_ThrowsBusinessRuleException`
- `ProcessOrder_WhenWarehouseCodeNull_ThrowsArgumentNullException`

### Rules

- One test class per production class.
- No logic in tests — no `if`, `for`, or `switch`.
- Mock all external dependencies (database, HTTP, file system).
- Test edge cases and error paths, not just happy paths.
- Integration tests live in a separate project and may use a real database.

---

## 8. Entity Framework & Data Access

### DbContext

```csharp
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<FeedOrder> FeedOrders => Set<FeedOrder>();
    public DbSet<Warehouse> Warehouses => Set<Warehouse>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}
```

### Repository Pattern

```csharp
public interface IFeedOrderRepository
{
    Task<FeedOrder?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<IReadOnlyList<FeedOrder>> GetByCompanyAsync(string companyNumber, CancellationToken ct = default);
    Task AddAsync(FeedOrder order, CancellationToken ct = default);
}
```

### Rules

- Use **parameterized queries** for any raw SQL (see [SECURITY.md](SECURITY.md) §2.5).
- Prefer LINQ queries through EF Core over raw SQL.
- Use `AsNoTracking()` for read-only queries.
- Use migrations for schema changes — never modify production databases manually.
- Follow [SQL-AND-DATABASE.md](SQL-AND-DATABASE.md) for query optimization patterns.

---

## 9. Middleware Pipeline Order

Register middleware in the correct order in `Program.cs`:

```csharp
var app = builder.Build();

// 1. Exception handling (outermost)
app.UseMiddleware<GlobalExceptionMiddleware>();

// 2. HTTPS redirection
app.UseHttpsRedirection();

// 3. CORS (if needed)
app.UseCors();

// 4. Authentication
app.UseAuthentication();

// 5. Authorization
app.UseAuthorization();

// 6. Custom middleware (logging, request tracking)
app.UseMiddleware<RequestLoggingMiddleware>();

// 7. Endpoints
app.MapControllers();
app.MapHealthChecks("/health"); // See OBSERVABILITY.md

app.Run();
```

---

## 10. Code Quality

### Static Analysis

- Enable **nullable reference types** in all projects: `<Nullable>enable</Nullable>`.
- Enable **implicit usings**: `<ImplicitUsings>enable</ImplicitUsings>`.
- Treat warnings as errors in CI: `<TreatWarningsAsErrors>true</TreatWarningsAsErrors>`.
- Use `.editorconfig` for consistent formatting across the team.

### .editorconfig Essentials

```editorconfig
[*.cs]
indent_style = space
indent_size = 4
dotnet_sort_system_directives_first = true
csharp_new_line_before_open_brace = all
csharp_preferred_modifier_order = public, private, protected, internal, static, extern, new, virtual, abstract, sealed, override, readonly, unsafe, volatile, async
```

---

## Quick Reference

| Question | Answer |
|----------|--------|
| Project structure? | Api / Core / Infrastructure / Shared |
| DI lifetime for services? | `Scoped` (default) |
| Async suffix? | Yes — `GetOrderByIdAsync` |
| `.Result` or `.Wait()`? | Never — always `await` |
| Test framework? | xUnit + Moq |
| Test naming? | `Method_Condition_Expected` |
| Raw SQL allowed? | Only parameterized; prefer LINQ |
| Where do secrets go? | Vault / env vars — never appsettings |

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — new document for agentic pipeline |
