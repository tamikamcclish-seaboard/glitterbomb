using System.Net;
using System.Net.Http.Json;
using NSubstitute;
using FarmPurchaseRequest.Api.Models;

namespace FarmPurchaseRequest.Api.Tests;

public class RequestEndpointsTests : IClassFixture<ApiTestFixture>
{
    private readonly HttpClient _client;
    private readonly ApiTestFixture _fixture;

    public RequestEndpointsTests(ApiTestFixture fixture)
    {
        _fixture = fixture;
        _client = fixture.CreateClient();
    }

    [Fact]
    public async Task SubmitRequest_ValidPayload_ReturnsCreated()
    {
        // Arrange
        var dto = new SubmitRequestDto
        {
            Items = new List<RequestLineItemDto>
            {
                new() { ItemId = 1, Quantity = 3 },
                new() { ItemId = 2, Quantity = 1 },
            }
        };
        _fixture.RequestService.SubmitRequestAsync(
            Arg.Any<string>(), Arg.Any<string>(), Arg.Any<string>(), Arg.Any<List<RequestLineItemDto>>()
        ).Returns(42);

        // Act
        var response = await _client.PostAsJsonAsync("/api/requests", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task SubmitRequest_EmptyItems_ReturnsBadRequest()
    {
        // Arrange
        var dto = new SubmitRequestDto { Items = new List<RequestLineItemDto>() };

        // Act
        var response = await _client.PostAsJsonAsync("/api/requests", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task SubmitRequest_InvalidItemId_ReturnsBadRequest()
    {
        // Arrange
        var dto = new SubmitRequestDto
        {
            Items = new List<RequestLineItemDto> { new() { ItemId = 0, Quantity = 1 } }
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/requests", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task SubmitRequest_ZeroQuantity_ReturnsBadRequest()
    {
        // Arrange
        var dto = new SubmitRequestDto
        {
            Items = new List<RequestLineItemDto> { new() { ItemId = 1, Quantity = 0 } }
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/requests", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
