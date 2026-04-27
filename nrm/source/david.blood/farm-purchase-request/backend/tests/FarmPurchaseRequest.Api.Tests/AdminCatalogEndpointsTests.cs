using System.Net;
using System.Net.Http.Json;
using NSubstitute;
using FarmPurchaseRequest.Api.Models;

namespace FarmPurchaseRequest.Api.Tests;

public class AdminCatalogEndpointsTests : IClassFixture<ApiTestFixture>
{
    private readonly HttpClient _client;
    private readonly ApiTestFixture _fixture;

    public AdminCatalogEndpointsTests(ApiTestFixture fixture)
    {
        _fixture = fixture;
        _client = fixture.CreateClient();
    }

    [Fact]
    public async Task AdminGetItems_ReturnsAllItemsIncludingInactive()
    {
        // Arrange ΓÇö DevAuthHandler includes Procurement role
        var items = new List<CatalogItem>
        {
            new() { Id = 1, Name = "Fence Wire", IsActive = true, CategoryId = 1, CategoryName = "Farm Supplies" },
            new() { Id = 2, Name = "Old Pipe", IsActive = false, CategoryId = 1, CategoryName = "Farm Supplies" },
        };
        _fixture.CatalogService.GetAllItemsAsync().Returns(items);

        // Act
        var response = await _client.GetAsync("/api/admin/items");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<List<CatalogItem>>();
        Assert.NotNull(result);
        Assert.Equal(2, result.Count);
    }

    [Fact]
    public async Task AdminCreateItem_ValidPayload_ReturnsCreated()
    {
        // Arrange
        var dto = new CreateItemDto { Name = "New Item", Description = "Desc", CategoryId = 1 };
        var created = new CatalogItem { Id = 100, Name = "New Item", Description = "Desc", CategoryId = 1, CategoryName = "Farm Supplies", IsActive = true };
        _fixture.CatalogService.CreateItemAsync(Arg.Any<CreateItemDto>()).Returns(created);

        // Act
        var response = await _client.PostAsJsonAsync("/api/admin/items", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<CatalogItem>();
        Assert.NotNull(result);
        Assert.Equal("New Item", result.Name);
    }

    [Fact]
    public async Task AdminCreateItem_EmptyName_ReturnsBadRequest()
    {
        // Arrange
        var dto = new CreateItemDto { Name = "", CategoryId = 1 };

        // Act
        var response = await _client.PostAsJsonAsync("/api/admin/items", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task AdminCreateItem_InvalidCategory_ReturnsBadRequest()
    {
        // Arrange
        var dto = new CreateItemDto { Name = "Test", CategoryId = 0 };

        // Act
        var response = await _client.PostAsJsonAsync("/api/admin/items", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task AdminUpdateItem_ValidPayload_ReturnsOk()
    {
        // Arrange
        var dto = new UpdateItemDto { Name = "Updated", Description = "New desc", CategoryId = 1 };
        var updated = new CatalogItem { Id = 1, Name = "Updated", Description = "New desc", CategoryId = 1, CategoryName = "Farm Supplies", IsActive = true };
        _fixture.CatalogService.UpdateItemAsync(1, Arg.Any<UpdateItemDto>()).Returns(updated);

        // Act
        var response = await _client.PutAsJsonAsync("/api/admin/items/1", dto);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<CatalogItem>();
        Assert.NotNull(result);
        Assert.Equal("Updated", result.Name);
    }

    [Fact]
    public async Task AdminUpdateItem_NotFound_ReturnsNotFound()
    {
        // Arrange
        var dto = new UpdateItemDto { Name = "Updated", CategoryId = 1 };
        _fixture.CatalogService.UpdateItemAsync(999, Arg.Any<UpdateItemDto>()).Returns((CatalogItem?)null);

        // Act
        var response = await _client.PutAsJsonAsync("/api/admin/items/999", dto);

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task AdminUpdateItem_EmptyName_ReturnsBadRequest()
    {
        // Arrange
        var dto = new UpdateItemDto { Name = "  ", CategoryId = 1 };

        // Act
        var response = await _client.PutAsJsonAsync("/api/admin/items/1", dto);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task AdminToggleActive_ExistingItem_ReturnsNoContent()
    {
        // Arrange
        _fixture.CatalogService.ToggleActiveAsync(1, false).Returns(true);
        var payload = new ToggleActiveDto { IsActive = false };

        // Act
        var response = await _client.PatchAsJsonAsync("/api/admin/items/1/active", payload);

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task AdminToggleActive_NonExistentItem_ReturnsNotFound()
    {
        // Arrange
        _fixture.CatalogService.ToggleActiveAsync(999, true).Returns(false);
        var payload = new ToggleActiveDto { IsActive = true };

        // Act
        var response = await _client.PatchAsJsonAsync("/api/admin/items/999/active", payload);

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
