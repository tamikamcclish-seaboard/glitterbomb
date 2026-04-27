namespace StarLog.Api.DTOs.Tasks;

public class CreateTaskItemDto
{
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public int? ProjectId { get; set; }
}
