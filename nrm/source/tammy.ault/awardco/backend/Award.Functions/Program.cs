using Award.Api.Data;
using Microsoft.Azure.Functions.Worker;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Serilog;

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

var host = new HostBuilder()
    .UseSerilog((context, services, configuration) => configuration
        .ReadFrom.Configuration(context.Configuration)
        .ReadFrom.Services(services)
        .Enrich.FromLogContext()
        .WriteTo.Console())
    .ConfigureFunctionsWorkerDefaults()
    .ConfigureServices((context, services) =>
    {
        services.AddApplicationInsightsTelemetryWorkerService();
        services.ConfigureFunctionsApplicationInsights();

        var connectionString = context.Configuration["ConnectionStrings:AwardDb"];
        if (string.IsNullOrEmpty(connectionString) || connectionString.Contains("DataSource="))
        {
            services.AddDbContext<AwardDbContext>(options =>
                options.UseSqlite(connectionString ?? "DataSource=award.db"));
        }
        else
        {
            services.AddDbContext<AwardDbContext>(options =>
                options.UseSqlServer(connectionString));
        }
    })
    .Build();

host.Run();
