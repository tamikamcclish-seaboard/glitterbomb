using Dapper;
using Microsoft.Data.SqlClient;
using FarmPurchaseRequest.Api.Models;

namespace FarmPurchaseRequest.Api.Services;

public class CatalogService : ICatalogService
{
    private readonly string _connectionString;

    public CatalogService(string connectionString)
    {
        _connectionString = connectionString;
    }

    public async Task<IEnumerable<Category>> GetCategoriesAsync()
    {
        using var conn = new SqlConnection(_connectionString);
        return await conn.QueryAsync<Category>("""
            SELECT c.Id, c.Name, c.Icon, c.SortOrder,
                   (SELECT COUNT(*) FROM CatalogItems ci WHERE ci.CategoryId = c.Id AND ci.IsActive = 1) AS ItemCount
            FROM Categories c
            ORDER BY c.SortOrder
            """);
    }

    public async Task<IEnumerable<CatalogItem>> GetItemsAsync(int? categoryId = null, string? search = null, string? farmType = null, string? farmSize = null)
    {
        using var conn = new SqlConnection(_connectionString);

        var sql = """
            SELECT ci.Id, ci.Name, ci.Description, ci.CategoryId, c.Name AS CategoryName,
                   ci.ImageUrl, ci.AllowedFarmTypes, ci.AllowedFarmSizes, ci.IsActive, ci.CreatedAt, ci.UpdatedAt
            FROM CatalogItems ci
            INNER JOIN Categories c ON ci.CategoryId = c.Id
            WHERE ci.IsActive = 1
            """;

        var parameters = new DynamicParameters();

        if (categoryId.HasValue)
        {
            sql += " AND ci.CategoryId = @CategoryId";
            parameters.Add("CategoryId", categoryId.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            sql += " AND (ci.Name LIKE @Search OR ci.Description LIKE @Search)";
            parameters.Add("Search", $"%{search}%");
        }

        if (!string.IsNullOrWhiteSpace(farmType))
        {
            sql += " AND (ci.AllowedFarmTypes IS NULL OR ci.AllowedFarmTypes LIKE @FarmType)";
            parameters.Add("FarmType", $"%{farmType}%");
        }

        if (!string.IsNullOrWhiteSpace(farmSize))
        {
            sql += " AND (ci.AllowedFarmSizes IS NULL OR ci.AllowedFarmSizes LIKE @FarmSize)";
            parameters.Add("FarmSize", $"%{farmSize}%");
        }

        sql += " ORDER BY ci.Name";

        return await conn.QueryAsync<CatalogItem>(sql, parameters);
    }

    public async Task<CatalogItem?> GetItemByIdAsync(int id)
    {
        using var conn = new SqlConnection(_connectionString);
        return await conn.QueryFirstOrDefaultAsync<CatalogItem>("""
            SELECT ci.Id, ci.Name, ci.Description, ci.CategoryId, c.Name AS CategoryName,
                   ci.ImageUrl, ci.AllowedFarmTypes, ci.AllowedFarmSizes, ci.IsActive, ci.CreatedAt, ci.UpdatedAt
            FROM CatalogItems ci
            INNER JOIN Categories c ON ci.CategoryId = c.Id
            WHERE ci.Id = @Id
            """, new { Id = id });
    }

    // ΓöÇΓöÇ Admin Methods ΓöÇΓöÇ

    public async Task<IEnumerable<CatalogItem>> GetAllItemsAsync()
    {
        using var conn = new SqlConnection(_connectionString);
        return await conn.QueryAsync<CatalogItem>("""
            SELECT ci.Id, ci.Name, ci.Description, ci.CategoryId, c.Name AS CategoryName,
                   ci.ImageUrl, ci.AllowedFarmTypes, ci.AllowedFarmSizes, ci.IsActive, ci.CreatedAt, ci.UpdatedAt
            FROM CatalogItems ci
            INNER JOIN Categories c ON ci.CategoryId = c.Id
            ORDER BY ci.Name
            """);
    }

    public async Task<CatalogItem> CreateItemAsync(CreateItemDto dto)
    {
        using var conn = new SqlConnection(_connectionString);
        var id = await conn.QuerySingleAsync<int>("""
            INSERT INTO CatalogItems (Name, Description, CategoryId, ImageUrl, AllowedFarmTypes, AllowedFarmSizes)
            OUTPUT INSERTED.Id
            VALUES (@Name, @Description, @CategoryId, @ImageUrl, @AllowedFarmTypes, @AllowedFarmSizes)
            """, new { dto.Name, dto.Description, dto.CategoryId, dto.ImageUrl, dto.AllowedFarmTypes, dto.AllowedFarmSizes });

        return (await GetItemByIdAsync(id))!;
    }

    public async Task<CatalogItem?> UpdateItemAsync(int id, UpdateItemDto dto)
    {
        using var conn = new SqlConnection(_connectionString);
        var rows = await conn.ExecuteAsync("""
            UPDATE CatalogItems
            SET Name = @Name, Description = @Description, CategoryId = @CategoryId,
                ImageUrl = @ImageUrl, AllowedFarmTypes = @AllowedFarmTypes, AllowedFarmSizes = @AllowedFarmSizes,
                UpdatedAt = GETUTCDATE()
            WHERE Id = @Id
            """, new { dto.Name, dto.Description, dto.CategoryId, dto.ImageUrl, dto.AllowedFarmTypes, dto.AllowedFarmSizes, Id = id });

        return rows > 0 ? await GetItemByIdAsync(id) : null;
    }

    public async Task<bool> ToggleActiveAsync(int id, bool isActive)
    {
        using var conn = new SqlConnection(_connectionString);
        var rows = await conn.ExecuteAsync("""
            UPDATE CatalogItems
            SET IsActive = @IsActive, UpdatedAt = GETUTCDATE()
            WHERE Id = @Id
            """, new { IsActive = isActive, Id = id });

        return rows > 0;
    }
}
