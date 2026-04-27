namespace Award.Api.Models;

public class RewardSchedule
{
    public int Id { get; set; }
    public int MilestoneYear { get; set; }
    public decimal RewardAmount { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
