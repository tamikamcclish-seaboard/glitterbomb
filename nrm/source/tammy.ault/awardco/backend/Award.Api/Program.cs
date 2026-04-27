using Award.Api.Auth;
using Award.Api.Data;
using Award.Api.Middleware;
using Award.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// Serilog
builder.Host.UseSerilog((context, services, configuration) => configuration
    .ReadFrom.Configuration(context.Configuration)
    .ReadFrom.Services(services)
    .Enrich.FromLogContext()
    .WriteTo.Console());

// Database
var connectionString = builder.Configuration.GetConnectionString("AwardDb");
if (string.IsNullOrEmpty(connectionString) || connectionString.Contains("DataSource="))
{
    builder.Services.AddDbContext<AwardDbContext>(options =>
        options.UseSqlite(connectionString ?? "DataSource=award.db"));
}
else
{
    builder.Services.AddDbContext<AwardDbContext>(options =>
        options.UseSqlServer(connectionString));
}

// Authentication — dual scheme: SWA (Entra ID) + Token (reward redemption)
builder.Services.AddAuthentication(SwaAuthHandler.SchemeName)
    .AddScheme<SwaAuthOptions, SwaAuthHandler>(SwaAuthHandler.SchemeName, _ => { })
    .AddScheme<TokenAuthOptions, TokenAuthHandler>(TokenAuthHandler.SchemeName, options =>
    {
        var signingKey = builder.Configuration["TokenAuth:SigningKey"];
        if (string.IsNullOrEmpty(signingKey) || signingKey.Contains("default-dev"))
        {
            if (!builder.Environment.IsDevelopment())
                throw new InvalidOperationException("TokenAuth:SigningKey must be configured in non-development environments. Set it in Azure Key Vault or app settings.");
            signingKey = "default-dev-signing-key-change-in-production";
        }
        options.TokenSigningKey = signingKey;
    });

// Authorization
builder.Services.AddSingleton<IAuthorizationHandler, RoleRequirementHandler>();
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("HRAdmin", policy => policy.AddRequirements(new RoleRequirement(AppRoles.HRAdmin)))
    .AddPolicy("Manager", policy => policy.AddRequirements(new RoleRequirement(AppRoles.HRAdmin, AppRoles.Manager)))
    .AddPolicy("Payroll", policy => policy.AddRequirements(new RoleRequirement(AppRoles.HRAdmin, AppRoles.Payroll)))
    .AddPolicy("Employee", policy => policy.AddRequirements(new RoleRequirement(AppRoles.HRAdmin, AppRoles.Manager, AppRoles.Payroll, AppRoles.Employee)));

// Controllers + Swagger
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new() { Title = "Award API", Version = "v1" });
});

// CORS
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins(
                builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? new[] { "http://localhost:5173", "http://localhost:4280" })
            .WithHeaders("Content-Type", "Authorization", "X-Correlation-ID", "Accept")
            .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS");
    });
});

// Health checks
builder.Services.AddHealthChecks()
    .AddDbContextCheck<AwardDbContext>();

// Application services
builder.Services.AddScoped<IEmployeeService, EmployeeService>();
builder.Services.AddScoped<IAdpSyncService, AdpSyncService>();
builder.Services.AddScoped<IAdpClient, StubAdpClient>();
builder.Services.AddScoped<IRecognitionService, RecognitionService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IRewardService, RewardService>();
builder.Services.AddScoped<IPayrollExportService, PayrollExportService>();
builder.Services.AddScoped<ICardService, CardService>();
builder.Services.AddScoped<IBudgetService, BudgetService>();
builder.Services.AddScoped<IConfigService, ConfigService>();
builder.Services.AddScoped<IIntegrationStatusService, IntegrationStatusService>();
builder.Services.AddScoped<IReportService, ReportService>();

// QuestPDF license
QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;

var app = builder.Build();

// Middleware pipeline
app.UseMiddleware<CorrelationIdMiddleware>();
app.UseMiddleware<GlobalExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHealthChecks("/api/health-check");

// Ensure database is created in development
if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AwardDbContext>();
    db.Database.EnsureCreated();
}

app.Run();

// For WebApplicationFactory integration tests
public partial class Program { }
