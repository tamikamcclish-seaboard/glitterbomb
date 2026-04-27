namespace StarLog.Api.DTOs.Projects;

public class ProjectDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public decimal? AllocatedHours { get; set; }
    public decimal ActualHours { get; set; }
    public decimal? RemainingHours { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
