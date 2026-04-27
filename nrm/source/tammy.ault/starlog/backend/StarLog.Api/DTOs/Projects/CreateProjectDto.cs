namespace StarLog.Api.DTOs.Projects;

public class CreateProjectDto
{
    public string Name { get; set; } = string.Empty;
    public decimal? AllocatedHours { get; set; }
}
