using System.Net;
using System.Net.Http.Json;
using NSubstitute;
using FarmPurchaseRequest.Api.Models;

namespace FarmPurchaseRequest.Api.Tests;

public class AdminRequestEndpointsTests : IClassFixture<ApiTestFixture>
{
    private readonly HttpClient _client;
    private readonly ApiTestFixture _fixture;

    public AdminRequestEndpointsTests(ApiTestFixture fixture)
    {
        _fixture = fixture;
        _client = fixture.CreateClient();
    }

    [Fact]
    public async Task AdminGetRequests_ReturnsAllRequestsWithLineItems()
    {
        // Arrange
        var requests = new List<PurchaseRequest>
        {
            new()
            {
                Id = 1,
                SubmitterId = "user1",
                SubmitterName = "John Doe",
                SubmitterEmail = "john@farm.com",
                Status = "pending",
                SubmittedAt = DateTime.UtcNow,
                LineItems = new List<RequestLineItemDetail>
                {
                    new() { Id = 1, RequestId = 1, ItemId = 1, ItemName = "Fence Wire", Quantity = 5 },
                    new() { Id = 2, RequestId = 1, ItemId = 2, ItemName = "Gate Hinge", Quantity = 10 },
                }
            },
            new()
            {
                Id = 2,
                SubmitterId = "user2",
                SubmitterName = "Jane Smith",
                SubmitterEmail = "jane@farm.com",
                Status = "received",
                SubmittedAt = DateTime.UtcNow.AddHours(-2),
                ReceivedAt = DateTime.UtcNow.AddHours(-1),
                LineItems = new List<RequestLineItemDetail>
                {
                    new() { Id = 3, RequestId = 2, ItemId = 3, ItemName = "Tractor Oil", Quantity = 2 },
                }
            }
        };
        _fixture.RequestService.GetAllRequestsAsync().Returns(requests);

        // Act
        var response = await _client.GetAsync("/api/admin/requests");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<List<PurchaseRequest>>();
        Assert.NotNull(result);
        Assert.Equal(2, result.Count);
        Assert.Equal(2, result[0].LineItems.Count);
        Assert.Single(result[1].LineItems);
    }

    [Fact]
    public async Task AdminMarkReceived_ExistingPendingRequest_ReturnsNoContent()
    {
        // Arrange
        _fixture.RequestService.MarkReceivedAsync(1).Returns(true);

        // Act
        var response = await _client.PatchAsync("/api/admin/requests/1/received", null);

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task AdminMarkReceived_NonExistentRequest_ReturnsNotFound()
    {
        // Arrange
        _fixture.RequestService.MarkReceivedAsync(999).Returns(false);

        // Act
        var response = await _client.PatchAsync("/api/admin/requests/999/received", null);

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task AdminMarkReceived_AlreadyReceived_ReturnsNotFound()
    {
        // Arrange ΓÇö MarkReceivedAsync returns false when already received (SQL WHERE Status = 'pending')
        _fixture.RequestService.MarkReceivedAsync(2).Returns(false);

        // Act
        var response = await _client.PatchAsync("/api/admin/requests/2/received", null);

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
