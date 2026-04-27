namespace StarLog.Api.DTOs.Projects;

public class UpdateProjectDto
{
    public string Name { get; set; } = string.Empty;
    public decimal? AllocatedHours { get; set; }
}
