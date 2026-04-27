namespace Award.Api.Models;

public enum EventType
{
    Birthday,
    ServiceAnniversary,
    MilestoneAnniversary,
    FirstDay
}

public enum DeliveryMethod
{
    Email,
    PhysicalCard
}

public enum DeliveryStatus
{
    Pending,
    Sent,
    Queued,
    Printed,
    Distributed
}

public class RecognitionEvent
{
    public int Id { get; set; }
    public int EmployeeId { get; set; }
    public EventType EventType { get; set; }
    public DateTime EventDate { get; set; }
    public int? YearsOfService { get; set; }
    public DeliveryMethod DeliveryMethod { get; set; }
    public DeliveryStatus DeliveryStatus { get; set; } = DeliveryStatus.Pending;
    public bool ManagerNotified { get; set; }
    public DateTime? ManagerNotifiedAt { get; set; }
    public bool HasMonetaryReward { get; set; }
    public decimal? RewardAmount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ProcessedAt { get; set; }

    public Employee Employee { get; set; } = null!;
    public RewardTransaction? RewardTransaction { get; set; }
    public PhysicalCardQueue? PhysicalCard { get; set; }
    public ICollection<EmailLog> EmailLogs { get; set; } = new List<EmailLog>();
}
