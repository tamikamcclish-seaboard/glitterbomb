using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using NSubstitute;
using FarmPurchaseRequest.Api.Services;

namespace FarmPurchaseRequest.Api.Tests;

public class ApiTestFixture : IDisposable
{
    public WebApplicationFactory<Program> Factory { get; }
    public ICatalogService CatalogService { get; }
    public IRequestService RequestService { get; }

    public ApiTestFixture()
    {
        CatalogService = Substitute.For<ICatalogService>();
        RequestService = Substitute.For<IRequestService>();

        Factory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder =>
            {
                builder.ConfigureServices(services =>
                {
                    // Remove the real service registrations
                    var catalogDescriptor = services.FirstOrDefault(d => d.ServiceType == typeof(ICatalogService));
                    if (catalogDescriptor != null) services.Remove(catalogDescriptor);

                    var requestDescriptor = services.FirstOrDefault(d => d.ServiceType == typeof(IRequestService));
                    if (requestDescriptor != null) services.Remove(requestDescriptor);

                    // Register mocks
                    services.AddSingleton(CatalogService);
                    services.AddSingleton(RequestService);
                });
            });
    }

    public HttpClient CreateClient() => Factory.CreateClient();

    public void Dispose()
    {
        Factory.Dispose();
        GC.SuppressFinalize(this);
    }
}
