namespace StarLog.Api.DTOs.Users;

public class CurrentUserDto
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string ResourceType { get; set; } = string.Empty;
    public string? ManagerName { get; set; }
    public List<string> Permissions { get; set; } = new();
}
