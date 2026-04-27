using FluentValidation;
using FluentValidation.AspNetCore;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Serilog;
using WorkCockpit.Api.Auth;
using WorkCockpit.Api.Data;
using WorkCockpit.Api.Data.Seeds;
using WorkCockpit.Api.Middleware;
using WorkCockpit.Api.Services;
using WorkCockpit.Api.Validators;

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    // Serilog
    builder.Host.UseSerilog((ctx, lc) => lc
        .ReadFrom.Configuration(ctx.Configuration)
        .WriteTo.Console());

    // EF Core
    builder.Services.AddDbContext<WorkCockpitDbContext>(options =>
        options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

    // Application services
    builder.Services.AddSingleton<AgingCalculationService>();
    builder.Services.AddScoped<WorkItemService>();
    builder.Services.AddScoped<SettingsService>();
    builder.Services.AddScoped<DelegationDecayService>();

    // CORS — SWA origin for local dev
    builder.Services.AddCors(options =>
        options.AddPolicy("SwaPolicy", p =>
            p.WithOrigins(
                "http://localhost:4280",
                "https://localhost:4280",
                builder.Configuration["SwaOrigin"] ?? "https://localhost:4280")
             .AllowAnyMethod()
             .AllowAnyHeader()));

    // Authentication — pass-through; SwaAuthMiddleware decodes the SWA header first
    builder.Services.AddAuthentication("SWA")
        .AddScheme<AuthenticationSchemeOptions, SwaAuthHandler>("SWA", _ => { });

    builder.Services.AddAuthorization(AuthorizationPolicies.Register);

    // Controllers + Swagger + FluentValidation
    builder.Services.AddControllers();
    builder.Services.AddValidatorsFromAssemblyContaining<WorkCockpit.Api.Validators.CreateWorkItemDtoValidator>();
    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen(c =>
    {
        c.SwaggerDoc("v1", new() { Title = "Work Cockpit API", Version = "v1" });
    });

    var app = builder.Build();

    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI();

        // Auto-migrate and seed in dev
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<WorkCockpitDbContext>();
        await db.Database.MigrateAsync();
        await DatabaseSeeder.SeedAsync(db);
    }

    app.UseSerilogRequestLogging();
    app.UseCors("SwaPolicy");

    // SWA auth middleware must run before UseAuthentication so context.User is populated
    app.UseMiddleware<SwaAuthMiddleware>();
    app.UseAuthentication();
    app.UseAuthorization();

    app.MapControllers();

    await app.RunAsync();
}
catch (Exception ex) when (ex is not HostAbortedException)
{
    Log.Fatal(ex, "Application terminated unexpectedly");
}
finally
{
    Log.CloseAndFlush();
}

public partial class Program { } // for integration test access
