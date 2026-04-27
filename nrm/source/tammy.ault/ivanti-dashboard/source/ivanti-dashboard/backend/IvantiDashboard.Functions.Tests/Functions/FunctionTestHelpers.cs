namespace IvantiDashboard.Functions.Tests.Functions;

using Azure.Core.Serialization;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.Extensions.Options;
using Moq;

internal static class FunctionTestHelpers
{
    public static Mock<FunctionContext> CreateMockContext()
    {
        var workerOptions = new WorkerOptions { Serializer = new JsonObjectSerializer() };

        var serviceProvider = new Mock<IServiceProvider>();
        serviceProvider
            .Setup(s => s.GetService(typeof(IOptions<WorkerOptions>)))
            .Returns(Options.Create(workerOptions));

        var context = new Mock<FunctionContext>();
        context.Setup(c => c.InstanceServices).Returns(serviceProvider.Object);
        return context;
    }

    public static HttpRequestData CreateMockHttpRequest(FunctionContext context)
    {
        var request = new Mock<HttpRequestData>(context);
        request.Setup(r => r.CreateResponse()).Returns(() =>
        {
            var response = new Mock<HttpResponseData>(context);
            response.SetupProperty(r => r.StatusCode);
            response.SetupProperty(r => r.Headers, new HttpHeadersCollection());
            response.SetupProperty(r => r.Body, new MemoryStream());
            return response.Object;
        });
        return request.Object;
    }
}
