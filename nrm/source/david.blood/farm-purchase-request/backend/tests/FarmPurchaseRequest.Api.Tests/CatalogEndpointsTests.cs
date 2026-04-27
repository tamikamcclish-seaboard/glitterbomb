using System.Net;
using System.Net.Http.Json;
using NSubstitute;
using FarmPurchaseRequest.Api.Models;

namespace FarmPurchaseRequest.Api.Tests;

public class CatalogEndpointsTests : IClassFixture<ApiTestFixture>
{
    private readonly HttpClient _client;
    private readonly ApiTestFixture _fixture;

    public CatalogEndpointsTests(ApiTestFixture fixture)
    {
        _fixture = fixture;
        _client = fixture.CreateClient();
    }

    [Fact]
    public async Task GetCategories_ReturnsOkWithCategories()
    {
        // Arrange
        var categories = new List<Category>
        {
            new() { Id = 1, Name = "Farm Supplies", Icon = "Agriculture", SortOrder = 1, ItemCount = 5 },
            new() { Id = 2, Name = "Equipment & Parts", Icon = "Build", SortOrder = 2, ItemCount = 3 },
        };
        _fixture.CatalogService.GetCategoriesAsync().Returns(categories);

        // Act
        var response = await _client.GetAsync("/api/categories");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<List<Category>>();
        Assert.NotNull(result);
        Assert.Equal(2, result.Count);
        Assert.Equal("Farm Supplies", result[0].Name);
    }

    [Fact]
    public async Task GetItems_NoFilters_ReturnsAllActiveItems()
    {
        // Arrange
        var items = new List<CatalogItem>
        {
            new() { Id = 1, Name = "Fence Wire", CategoryId = 1, CategoryName = "Farm Supplies", IsActive = true },
            new() { Id = 2, Name = "Tractor Oil", CategoryId = 2, CategoryName = "Equipment & Parts", IsActive = true },
        };
        _fixture.CatalogService.GetItemsAsync(null, null).Returns(items);

        // Act
        var response = await _client.GetAsync("/api/items");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<List<CatalogItem>>();
        Assert.NotNull(result);
        Assert.Equal(2, result.Count);
    }

    [Fact]
    public async Task GetItems_WithCategoryFilter_PassesCategoryToService()
    {
        // Arrange
        var items = new List<CatalogItem>
        {
            new() { Id = 1, Name = "Fence Wire", CategoryId = 1, CategoryName = "Farm Supplies", IsActive = true },
        };
        _fixture.CatalogService.GetItemsAsync(1, null).Returns(items);

        // Act
        var response = await _client.GetAsync("/api/items?category=1");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<List<CatalogItem>>();
        Assert.NotNull(result);
        Assert.Single(result);
    }

    [Fact]
    public async Task GetItems_WithSearchFilter_PassesSearchToService()
    {
        // Arrange
        var items = new List<CatalogItem>
        {
            new() { Id = 1, Name = "Fence Wire", CategoryId = 1, CategoryName = "Farm Supplies", IsActive = true },
        };
        _fixture.CatalogService.GetItemsAsync(null, "fence").Returns(items);

        // Act
        var response = await _client.GetAsync("/api/items?search=fence");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<List<CatalogItem>>();
        Assert.NotNull(result);
        Assert.Single(result);
        Assert.Equal("Fence Wire", result[0].Name);
    }

    [Fact]
    public async Task GetItemById_ExistingItem_ReturnsOk()
    {
        // Arrange
        var item = new CatalogItem { Id = 1, Name = "Fence Wire", CategoryId = 1, CategoryName = "Farm Supplies", IsActive = true };
        _fixture.CatalogService.GetItemByIdAsync(1).Returns(item);

        // Act
        var response = await _client.GetAsync("/api/items/1");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<CatalogItem>();
        Assert.NotNull(result);
        Assert.Equal("Fence Wire", result.Name);
    }

    [Fact]
    public async Task GetItemById_NonExistentItem_ReturnsNotFound()
    {
        // Arrange
        _fixture.CatalogService.GetItemByIdAsync(999).Returns((CatalogItem?)null);

        // Act
        var response = await _client.GetAsync("/api/items/999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
