namespace StarLog.Api.DTOs.Users;

public class SyncResultDto
{
    public int Created { get; set; }
    public int Updated { get; set; }
    public int Deactivated { get; set; }
    public int Total { get; set; }
    public List<string> Errors { get; set; } = new();
    public DateTime SyncedAt { get; set; }
}
