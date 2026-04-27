using FarmPurchaseRequest.Api.Models;

namespace FarmPurchaseRequest.Api.Services;

public interface ICatalogService
{
    Task<IEnumerable<Category>> GetCategoriesAsync();
    Task<IEnumerable<CatalogItem>> GetItemsAsync(int? categoryId = null, string? search = null, string? farmType = null, string? farmSize = null);
    Task<CatalogItem?> GetItemByIdAsync(int id);

    // Admin
    Task<IEnumerable<CatalogItem>> GetAllItemsAsync();
    Task<CatalogItem> CreateItemAsync(CreateItemDto dto);
    Task<CatalogItem?> UpdateItemAsync(int id, UpdateItemDto dto);
    Task<bool> ToggleActiveAsync(int id, bool isActive);
}
