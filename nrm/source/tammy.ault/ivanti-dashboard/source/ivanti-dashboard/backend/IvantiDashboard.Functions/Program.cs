using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Builder;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using IvantiDashboard.Functions.Services;

var builder = FunctionsApplication.CreateBuilder(args);

builder.ConfigureFunctionsWebApplication();

builder.Services
    .AddApplicationInsightsTelemetryWorkerService()
    .ConfigureFunctionsApplicationInsights();

// IvantiCredentialService — singleton (resolves IConfiguration + ILogger from DI)
builder.Services.AddSingleton<IvantiCredentialService>();

// Typed HttpClient for IIvantiApiClient → IvantiApiClient
builder.Services.AddHttpClient<IIvantiApiClient, IvantiApiClient>((sp, client) =>
{
    var config = sp.GetRequiredService<IConfiguration>();
    client.BaseAddress = new Uri(config["Ivanti:BaseUrl"]!);
    client.DefaultRequestHeaders.Add("Accept", "application/json");
    client.Timeout = TimeSpan.FromSeconds(30);
})
.AddStandardResilienceHandler();

// IBlobCacheService — singleton
builder.Services.AddSingleton<IBlobCacheService>(sp =>
{
    var config = sp.GetRequiredService<IConfiguration>();
    return new BlobCacheService(config["AzureWebJobsStorage"]!);
});

builder.Build().Run();
