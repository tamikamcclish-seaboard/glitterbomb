using Azure.Identity;
using Microsoft.Azure.Functions.Worker;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Graph;
using Serilog;
using StarLog.Api.Configuration;
using StarLog.Api.Data;
using StarLog.Functions.Configuration;
using StarLog.Functions.Services;

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    Log.Information("Starting StarLog Functions host");

    var host = new HostBuilder()
        .ConfigureFunctionsWorkerDefaults()
        .ConfigureAppConfiguration((context, config) =>
        {
            config.AddEnvironmentVariables();
        })
        .ConfigureServices((context, services) =>
        {
            // Serilog — structured logging
            services.AddLogging(lb => lb.AddSerilog(
                new LoggerConfiguration()
                    .ReadFrom.Configuration(context.Configuration)
                    .Enrich.FromLogContext()
                    .Enrich.WithProperty("Application", "StarLog.Functions")
                    .WriteTo.Console()
                    .CreateLogger()));

            // EF Core — same database as the API
            var connectionString = context.Configuration.GetConnectionString("StarLogDb");
            services.AddDbContext<StarLogDbContext>(options =>
                options.UseSqlServer(connectionString,
                    sqlOptions => sqlOptions.EnableRetryOnFailure()));

            // Graph API — same registration pattern as StarLog.Api
            var graphSettings = context.Configuration
                .GetSection(GraphSettings.SectionName)
                .Get<GraphSettings>();

            if (!string.IsNullOrEmpty(graphSettings?.TenantId)
                && !string.IsNullOrEmpty(graphSettings?.ClientId))
            {
                var credential = new ClientSecretCredential(
                    graphSettings.TenantId,
                    graphSettings.ClientId,
                    graphSettings.ClientSecret);

                services.AddSingleton(_ => new GraphServiceClient(
                    credential, new[] { "https://graph.microsoft.com/.default" }));
            }
            else
            {
                services.AddSingleton(_ => new GraphServiceClient(
                    new DefaultAzureCredential()));
            }

            // Email settings
            services.Configure<EmailSettings>(
                context.Configuration.GetSection(EmailSettings.SectionName));

            // Services
            services.AddScoped<IEmailReminderService, EmailReminderService>();
        })
        .Build();

    host.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "StarLog Functions host terminated unexpectedly");
}
finally
{
    Log.CloseAndFlush();
}
