namespace FarmPurchaseRequest.Api.Models;

public class Category
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Icon { get; set; } = "";
    public int SortOrder { get; set; }
    public int ItemCount { get; set; }
}

public class CatalogItem
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public int CategoryId { get; set; }
    public string CategoryName { get; set; } = "";
    public string? ImageUrl { get; set; }
    public string? AllowedFarmTypes { get; set; }
    public string? AllowedFarmSizes { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class CreateItemDto
{
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public int CategoryId { get; set; }
    public string? ImageUrl { get; set; }
    public string? AllowedFarmTypes { get; set; }
    public string? AllowedFarmSizes { get; set; }
}

public class UpdateItemDto
{
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public int CategoryId { get; set; }
    public string? ImageUrl { get; set; }
    public string? AllowedFarmTypes { get; set; }
    public string? AllowedFarmSizes { get; set; }
}

public class ToggleActiveDto
{
    public bool IsActive { get; set; }
}
